const historicalAnalysisService = require("../services/historicalAnalysisService");

async function getHistoricalAnalysis(req, res) {
    try {
        // 1. Get symbol from the URL
        const { symbol } = req.params;

        // 2. Get interval and limit from query parameters
        const { interval = "1h", limit = 100 } = req.query;

        // 3. Call the historical analysis service
        const analysis =
            await historicalAnalysisService.analyzeHistoricalMarketData(
                symbol,
                interval,
                Number(limit)
            );

        // 4. Send the analysis result
        res.status(200).json({
            success: true,
            data: analysis,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to analyze historical market data",
            error: error.message,
        });
    }
}

module.exports = {
    getHistoricalAnalysis,
};