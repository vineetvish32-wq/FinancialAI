const historicalMarketDataService =
    require("../services/historicalMarketDataService");

async function getHistoricalMarketData(req, res) {
    try {
        const { symbol } = req.params;

        const { interval = "1h", limit = 100 } = req.query;

        const historicalData =
            await historicalMarketDataService.fetchAndSaveHistoricalMarketData(
                symbol,
                interval,
                Number(limit)
            );
            
        res.status(200).json({
            success: true,
            data: historicalData,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch historical market data",
            error: error.message,
        });
    }
}

module.exports = {
    getHistoricalMarketData,
};