
const HistoricalMarketData = require("../models/HistoricalMarketData");
const MarketSignal = require("../models/MarketSignal");

const detectVolatilityAnomaly = async (
    symbol,
    interval = "1h",
    limit = 31
) => {
    // 1. Normalize the requested symbol.
    const normalizedSymbol = symbol.trim().toUpperCase();

    // 2. Fetch historical price candles.
    const candles = await HistoricalMarketData.find({
        symbol: normalizedSymbol,
        interval,
        close: { $exists: true, $ne: null }
    })
        .sort({ timestamp: -1 })
        .limit(limit);

    if (candles.length < 12) {
        throw new Error(
            "Not enough historical price data for volatility anomaly detection"
        );
    }

    // 3. Arrange candles chronologically.
    const orderedCandles = candles.reverse();

    const latestCandle =
        orderedCandles[orderedCandles.length - 1];

    const previousCandle =
        orderedCandles[orderedCandles.length - 2];

    // 4. Validate the latest closing prices.
    if (
        !Number.isFinite(latestCandle.close) ||
        latestCandle.close <= 0 ||
        !Number.isFinite(previousCandle.close) ||
        previousCandle.close <= 0
    ) {
        throw new Error(
            "Latest candles contain invalid closing prices"
        );
    }

    // 5. Calculate valid historical percentage returns.
    const returns = [];

    for (let i = 1; i < orderedCandles.length; i++) {
        const previousClose = orderedCandles[i - 1].close;
        const currentClose = orderedCandles[i].close;

        if (
            !Number.isFinite(previousClose) ||
            !Number.isFinite(currentClose) ||
            previousClose <= 0 ||
            currentClose <= 0
        ) {
            continue;
        }

        const returnValue =
            ((currentClose - previousClose) / previousClose) * 100;

        if (Number.isFinite(returnValue)) {
            returns.push(returnValue);
        }
    }

    if (returns.length < 11) {
        throw new Error(
            "Not enough valid returns for volatility anomaly detection"
        );
    }

    // 6. Calculate the actual latest candle return.
    const latestReturn =
        ((latestCandle.close - previousCandle.close) /
            previousCandle.close) * 100;

    if (!Number.isFinite(latestReturn)) {
        throw new Error(
            "Unable to calculate a valid latest price return"
        );
    }

    // 7. Use previous returns as the historical baseline.
    const historicalReturns = returns.slice(0, -1);

    const totalReturn = historicalReturns.reduce(
        (total, value) => total + value,
        0
    );

    const averageReturn =
        totalReturn / historicalReturns.length;

    if (!Number.isFinite(averageReturn)) {
        throw new Error(
            "Unable to calculate a valid historical average return"
        );
    }

    // 8. Calculate historical variance and standard deviation.
    const variance = historicalReturns.reduce(
        (total, value) =>
            total + Math.pow(value - averageReturn, 2),
        0
    ) / historicalReturns.length;

    const standardDeviation = Math.sqrt(variance);

    if (!Number.isFinite(standardDeviation)) {
        throw new Error(
            "Unable to calculate a valid historical standard deviation"
        );
    }

    // 9. Handle zero historical standard deviation.
    if (standardDeviation === 0) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isAnomaly: false,
            analysisAvailable: false,
            latestReturn,
            averageReturn,
            standardDeviation,
            volatilityZScore: null,
            message: "Historical returns have zero standard deviation"
        };
    }

    // 10. Calculate the latest return Z-score.
    const volatilityZScore = Math.abs(
        (latestReturn - averageReturn) / standardDeviation
    );

    if (!Number.isFinite(volatilityZScore)) {
        throw new Error(
            "Unable to calculate a valid volatility Z-score"
        );
    }

    const isAnomaly = volatilityZScore >= 2;

    // 11. Return metrics when no anomaly is detected.
    if (!isAnomaly) {
        return {
            symbol: normalizedSymbol,
            interval,
            assetType: latestCandle.assetType,
            isAnomaly: false,
            analysisAvailable: true,
            latestReturn,
            averageReturn,
            standardDeviation,
            volatilityZScore
        };
    }

    // 12. Determine anomaly severity.
    const severity =
        volatilityZScore >= 3 ? "high" : "medium";

    // 13. Build a signal compatible with MarketSignal schema.
    const signalData = {
        symbol: normalizedSymbol,
        assetType: latestCandle.assetType,
        signalType: "volatility_anomaly",
        severity,
        status: "open",
        interval,
        detectedAt: new Date(),

        periodStart: previousCandle.timestamp,
        periodEnd: latestCandle.timestamp,

        description:
            `Unusual price movement detected for ${normalizedSymbol}. ` +
            `Latest return: ${latestReturn.toFixed(2)}%, ` +
            `historical average return: ${averageReturn.toFixed(2)}%, ` +
            `Z-score: ${volatilityZScore.toFixed(2)}.`,

        evidence: {
            metric: "latest_return_z_score",
            observedValue: volatilityZScore,
            baselineValue: 0,
            deviationPercent: volatilityZScore * 100
        }
    };

    // 14. Save the detected signal in MongoDB.
    const signal = await MarketSignal.create(signalData);

    // 15. Return the saved signal and analysis metrics.
    return {
        ...signalData,
        signalId: signal._id,
        isAnomaly: true,
        analysisAvailable: true,
        latestReturn,
        averageReturn,
        standardDeviation,
        volatilityZScore
    };
};

module.exports = {
    detectVolatilityAnomaly
};
