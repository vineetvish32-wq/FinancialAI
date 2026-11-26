
const HistoricalMarketData = require("../models/HistoricalMarketData");

const { detectPriceAnomaly } = require("../services/priceAnomalyService");

const { detectVolumeAnomaly } = require("../services/volumeAnomalyService");

const {
  detectPriceVolumeDivergence,
} = require("../services/priceVolumeDivergenceService");

const {
  detectVolatilityAnomaly,
} = require("../services/volatilityAnomalyService");

// Resolve interval from the latest stored historical market record.
const resolveMarketInterval = async (symbol, requestedInterval) => {
  const normalizedSymbol = symbol.trim().toUpperCase();

  // Respect an interval explicitly supplied by the API user.
  if (requestedInterval) {
    return requestedInterval;
  }

  // Find the latest available historical record for this symbol.
  const latestRecord = await HistoricalMarketData.findOne({
    symbol: normalizedSymbol,
  })
    .sort({ timestamp: -1 })
    .select("interval")
    .lean();

  // Preserve the existing default if no record is found.
  return latestRecord?.interval || "1h";
};

async function detectPriceAnomalyController(req, res) {
  try {
    const { symbol } = req.params;
    const { interval: requestedInterval, limit = 31 } = req.query;

    const interval = await resolveMarketInterval(
      symbol,
      requestedInterval
    );

    const signal = await detectPriceAnomaly(
      symbol,
      interval,
      Number(limit)
    );

    if (!signal) {
      return res.status(200).json({
        success: true,
        message: "No price anomaly detected",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Price anomaly detected",
      data: signal,
    });
  } catch (error) {
    console.error("Price anomaly detection failed:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

const detectVolumeAnomalyController = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { interval: requestedInterval, limit = 31 } = req.query;

    const interval = await resolveMarketInterval(
      symbol,
      requestedInterval
    );

    const result = await detectVolumeAnomaly(
      symbol,
      interval,
      Number(limit)
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Volume anomaly detection failed:", error.message);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const detectPriceVolumeDivergenceController = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { interval: requestedInterval, limit = 31 } = req.query;

    const interval = await resolveMarketInterval(
      symbol,
      requestedInterval
    );

    const result = await detectPriceVolumeDivergence(
      symbol,
      interval,
      Number(limit)
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Price-volume divergence detection failed:", error.message);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const detectVolatilityAnomalyController = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { interval: requestedInterval, limit = 31 } = req.query;

    const interval = await resolveMarketInterval(
      symbol,
      requestedInterval
    );

    const result = await detectVolatilityAnomaly(
      symbol,
      interval,
      Number(limit)
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Volatility anomaly detection failed:", error.message);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  detectPriceAnomalyController,
  detectVolumeAnomalyController,
  detectPriceVolumeDivergenceController,
  detectVolatilityAnomalyController,
};
