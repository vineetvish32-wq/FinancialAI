
const HistoricalMarketData = require("../models/HistoricalMarketData");
const MarketSignal = require("../models/MarketSignal");

const detectPriceVolumeDivergence = async (
    symbol,
    interval = "1h",
    limit = 31
) => {
    const normalizedSymbol = symbol.trim().toUpperCase();

    // 1. Fetch historical candles.
    const candles = await HistoricalMarketData.find({
        symbol: normalizedSymbol,
        interval,
        close: { $exists: true, $ne: null }
    })
        .sort({ timestamp: -1 })
        .limit(limit);

    // 2. Check whether historical price records exist.
    if (candles.length < 2) {
        throw new Error(
            "Not enough historical price data for price-volume divergence detection"
        );
    }

    // 3. Arrange candles chronologically.
    const orderedCandles = candles.reverse();

    const previousCandle =
        orderedCandles[orderedCandles.length - 2];

    const latestCandle =
        orderedCandles[orderedCandles.length - 1];

    // 4. Check whether volume is available in both candles.
    const previousVolume = previousCandle.volume;
    const latestVolume = latestCandle.volume;

    if (
        !Number.isFinite(previousVolume) ||
        !Number.isFinite(latestVolume) ||
        previousVolume < 0 ||
        latestVolume < 0
    ) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isDivergence: false,
            volumeAvailable: false,
            analysisAvailable: false,
            message: "Volume data is not available for the latest two candles"
        };
    }

    // 5. Validate prices and volumes.
    const previousPrice = previousCandle.close;
    const latestPrice = latestCandle.close;

    if (
        !Number.isFinite(previousPrice) ||
        !Number.isFinite(latestPrice) ||
        previousPrice <= 0 ||
        latestPrice <= 0 ||
        previousVolume <= 0
    ) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isDivergence: false,
            volumeAvailable: true,
            analysisAvailable: false,
            message: "Invalid price or volume values for divergence analysis"
        };
    }

    // 6. Calculate price and volume percentage changes.
    const priceChange =
        ((latestPrice - previousPrice) / previousPrice) * 100;

    const volumeChange =
        ((latestVolume - previousVolume) / previousVolume) * 100;

    // 7. Determine movement directions.
    const priceIncreased = priceChange > 0;
    const priceDecreased = priceChange < 0;

    const volumeIncreased = volumeChange > 0;
    const volumeDecreased = volumeChange < 0;

    // 8. Identify divergence.
    let divergenceType = null;

    if (priceIncreased && volumeDecreased) {
        divergenceType = "PriceUpVolumeDown";
    } else if (priceDecreased && volumeIncreased) {
        divergenceType = "PriceDownVolumeUp";
    }

    // 9. Return metrics when no divergence is detected.
    if (!divergenceType) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isDivergence: false,
            volumeAvailable: true,
            analysisAvailable: true,
            priceChange,
            volumeChange,
            divergenceType: null
        };
    }

    // 10. Calculate percentage deviation.
    const deviationPercent = Math.abs(
        priceChange - volumeChange
    );

    // 11. Build signal using the MarketSignal schema.
    const signalData = {
        symbol: normalizedSymbol,
        assetType: latestCandle.assetType,
        signalType: "price_volume_divergence",
        severity: "medium",
        status: "open",
        interval,
        detectedAt: new Date(),

        periodStart: previousCandle.timestamp,
        periodEnd: latestCandle.timestamp,

        description:
            `Price-volume divergence detected for ${normalizedSymbol}. ` +
            `Divergence type: ${divergenceType}. ` +
            `Price changed by ${priceChange.toFixed(2)}% while ` +
            `volume changed by ${volumeChange.toFixed(2)}%.`,

        evidence: {
            metric: "price_volume_divergence",
            observedValue: priceChange,
            baselineValue: volumeChange,
            deviationPercent
        }
    };

    // 12. Save the signal in MongoDB.
    const signal = await MarketSignal.create(signalData);

    // 13. Return the saved signal and analysis metrics.
    return {
        ...signalData,
        signalId: signal._id,
        isDivergence: true,
        volumeAvailable: true,
        analysisAvailable: true,
        divergenceType,
        priceChange,
        volumeChange
    };
};

module.exports = {
    detectPriceVolumeDivergence
};
