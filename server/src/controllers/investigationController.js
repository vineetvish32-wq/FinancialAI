const {
    investigateMarket
} = require("../services/investigationService");

const investigateMarketController = async (req, res) => {
    try {
        const { question } = req.body;

        const result = await investigateMarket(question);

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    investigateMarketController
};