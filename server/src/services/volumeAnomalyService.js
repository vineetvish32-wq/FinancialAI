
const HistoricalMarketData = require("../models/HistoricalMarketData");
const MarketSignal = require("../models/MarketSignal");

const detectVolumeAnomaly = async (
    symbol,
    interval = "1h",
    limit = 31
) => {
    const normalizedSymbol = symbol.trim().toUpperCase();

    // 1. Fetch historical candles.
    const candles = await HistoricalMarketData.find({
        symbol: normalizedSymbol,
        interval
    })
        .sort({ timestamp: -1 })
        .limit(limit);

    // 2. Check whether historical records exist.
    if (candles.length === 0) {
        throw new Error(
            `No historical data found for ${normalizedSymbol} (${interval})`
        );
    }

    // 3. Arrange candles from oldest to newest.
    const orderedCandles = candles.reverse();

    // 4. Get the latest candle.
    const latestCandle =
        orderedCandles[orderedCandles.length - 1];

    const latestVolume = latestCandle.volume;

    // 5. Check whether the latest candle has valid volume.
    if (
        !Number.isFinite(latestVolume) ||
        latestVolume < 0
    ) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isAnomaly: false,
            volumeAvailable: false,
            analysisAvailable: false,
            message: "Volume data is not available for the latest candle"
        };
    }

    // 6. Check whether enough historical candles exist.
    if (orderedCandles.length < 12) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isAnomaly: false,
            volumeAvailable: true,
            analysisAvailable: false,
            latestVolume,
            message: "Not enough historical candles for volume anomaly analysis"
        };
    }

    // 7. Get valid historical volumes, excluding the latest candle.
    const historicalVolumes = orderedCandles
        .slice(0, -1)
        .map(candle => candle.volume)
        .filter(
            volume =>
                Number.isFinite(volume) &&
                volume >= 0
        );

    if (historicalVolumes.length < 11) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isAnomaly: false,
            volumeAvailable: true,
            analysisAvailable: false,
            latestVolume,
            validHistoricalVolumeCount: historicalVolumes.length,
            message: "Not enough valid historical volume values for anomaly detection"
        };
    }

    // 8. Calculate average historical volume.
    const totalVolume = historicalVolumes.reduce(
        (total, volume) => total + volume,
        0
    );

    const averageVolume =
        totalVolume / historicalVolumes.length;

    // 9. Calculate population standard deviation.
    const variance = historicalVolumes.reduce(
        (total, volume) =>
            total + Math.pow(volume - averageVolume, 2),
        0
    ) / historicalVolumes.length;

    const standardDeviation = Math.sqrt(variance);

    // 10. Handle a zero standard deviation.
    if (standardDeviation === 0) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isAnomaly: false,
            volumeAvailable: true,
            analysisAvailable: false,
            latestVolume,
            averageVolume,
            standardDeviation,
            zScore: null,
            message: "Volume baseline has zero standard deviation"
        };
    }

    // 11. Calculate the latest volume Z-score.
    const zScore =
        (latestVolume - averageVolume) /
        standardDeviation;

    const absoluteZScore = Math.abs(zScore);

    const isAnomaly = absoluteZScore >= 2;

    // 12. Return metrics if no anomaly is detected.
    if (!isAnomaly) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isAnomaly: false,
            volumeAvailable: true,
            analysisAvailable: true,
            latestVolume,
            averageVolume,
            standardDeviation,
            zScore,
            absoluteZScore
        };
    }

    // 13. Determine anomaly severity.
    const severity =
        absoluteZScore >= 3
            ? "high"
            : "medium";

    // 14. Calculate percentage deviation from baseline.
    const deviationPercent =
        averageVolume !== 0
            ? ((latestVolume - averageVolume) / averageVolume) * 100
            : 0;

    // 15. Build signal using the MarketSignal schema.
    const signalData = {
        symbol: normalizedSymbol,
        assetType: latestCandle.assetType,
        signalType: "volume_anomaly",
        severity,
        status: "open",
        interval,
        detectedAt: new Date(),

        periodStart: latestCandle.timestamp,
        periodEnd: latestCandle.timestamp,

        description:
            `Unusual trading volume detected for ${normalizedSymbol}. ` +
            `Latest volume: ${latestVolume.toFixed(2)}, ` +
            `average historical volume: ${averageVolume.toFixed(2)}, ` +
            `Z-score: ${zScore.toFixed(2)}.`,

        evidence: {
            metric: "volume",
            observedValue: latestVolume,
            baselineValue: averageVolume,
            deviationPercent
        }
    };

    // 16. Save the signal in MongoDB.
    const signal = await MarketSignal.create(signalData);

    // 17. Return the saved signal and calculated metrics.
    return {
        ...signalData,
        signalId: signal._id,
        isAnomaly: true,
        volumeAvailable: true,
        analysisAvailable: true,
        latestVolume,
        averageVolume,
        standardDeviation,
        zScore,
        absoluteZScore
    };
};

module.exports = {
    detectVolumeAnomaly
};
