const historicalMarketDataService = require("../services/historicalMarketDataService");

async function getHistoricalMarketData(req, res) {
  try {
    const { symbol } = req.params;

    const { interval = "1h", limit = 100 } = req.query;

    const historicalData =
      await historicalMarketDataService.fetchAndSaveHistoricalMarketData(
        symbol,
        interval,
        Number(limit),
      );

    res.status(200).json({
      success: true,
      data: historicalData,
    });
  } catch (error) {
    console.error(
      "Historical market data request failed:",
      error.message.replace(
        process.env.ALPHA_VANTAGE_API_KEY || "__NO_API_KEY__",
        "[REDACTED]",
      ),
    );

    res.status(500).json({
      success: false,
      message:
        "Failed to fetch historical market data. Please try again later.",
    });
  }
}

module.exports = {
  getHistoricalMarketData,
};
