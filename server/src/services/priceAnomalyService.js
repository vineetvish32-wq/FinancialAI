const HistoricalMarketData = require("../models/HistoricalMarketData");
const MarketSignal = require("../models/MarketSignal");

async function detectPriceAnomaly(
    symbol,
    interval = "1h",
    limit = 31
) {
    const normalizedSymbol = symbol.toUpperCase();

    // 1. Fetch recent historical candles
    const candles = await HistoricalMarketData.find({
        symbol: normalizedSymbol,
        interval,
    })
        .sort({ timestamp: -1 })
        .limit(limit);

    // Need enough candles to establish a baseline
    if (candles.length < 12) {
        throw new Error(
            "Not enough historical candles for price anomaly detection"
        );
    }

    // Change from newest-first to oldest-first
    candles.reverse();

    // 2. Calculate candle-to-candle percentage returns
    const returns = [];

    for (let i = 1; i < candles.length; i++) {
        const previousClose = candles[i - 1].close;
        const currentClose = candles[i].close;

        if (previousClose > 0) {
            const percentageReturn =
                ((currentClose - previousClose) / previousClose) * 100;

            returns.push(percentageReturn);
        }
    }

    // Latest return is the movement we want to evaluate
    const latestReturn = returns[returns.length - 1];

    // Use earlier returns as the historical baseline
    const baselineReturns = returns.slice(0, -1);

    if (baselineReturns.length < 10) {
        throw new Error(
            "Not enough baseline returns for price anomaly detection"
        );
    }

    // 3. Calculate baseline average return
    const averageReturn =
        baselineReturns.reduce((total, value) => total + value, 0) /
        baselineReturns.length;

    // 4. Calculate baseline variance
    const variance =
        baselineReturns.reduce(
            (total, value) =>
                total + Math.pow(value - averageReturn, 2),
            0
        ) / baselineReturns.length;

    // Standard deviation of historical returns
    const standardDeviation = Math.sqrt(variance);

    // Cannot calculate a meaningful Z-score with zero deviation
    if (standardDeviation === 0) {
        return null;
    }

    // 5. Calculate Z-score
    const zScore =
        (latestReturn - averageReturn) / standardDeviation;

    const absoluteZScore = Math.abs(zScore);

    // 6. Determine severity
    let severity = null;

    if (absoluteZScore >= 4) {
        severity = "critical";
    } else if (absoluteZScore >= 3) {
        severity = "high";
    } else if (absoluteZScore >= 2) {
        severity = "medium";
    }

    // No anomaly detected
    if (!severity) {
        return null;
    }

  // 7. Prepare signal data
const signalData = {
    symbol: normalizedSymbol,
    assetType: candles[candles.length - 1].assetType,
    signalType: "price_anomaly",
    severity,
    status: "open",
    interval,

    description:
        `Unusual price movement detected for ${normalizedSymbol}. ` +
        `Latest return: ${latestReturn.toFixed(4)}%, ` +
        `Z-score: ${zScore.toFixed(2)}.`,

    evidence: {
        metric: "price_return_percent",
        observedValue: latestReturn,
        baselineValue: averageReturn,
        deviationPercent: latestReturn - averageReturn,
    },

    periodStart: candles[candles.length - 2].timestamp,
    periodEnd: candles[candles.length - 1].timestamp,
};

// 8. Save signal to MongoDB
const savedSignal = await MarketSignal.create(signalData);

// 9. Return the saved signal
return savedSignal;

}

module.exports = {
    detectPriceAnomaly,
};