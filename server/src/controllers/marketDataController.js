const marketDataService = require("../services/marketDataService");

async function getMarketData(req, res) {
    try {
        const { symbol } = req.params;

        const marketData =
            await marketDataService.fetchAndSaveMarketData(symbol);

        res.status(200).json({
            success: true,
            data: marketData,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch market data",
            error: error.message,
        });
    }
}

module.exports = {
    getMarketData,
};