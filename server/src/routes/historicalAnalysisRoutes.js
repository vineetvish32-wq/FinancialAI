
const express = require("express");

const {
    getHistoricalAnalysis,
} = require("../controllers/historicalAnalysisController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/historical-analysis/{symbol}:
 *   get:
 *     summary: Analyze historical market data
 *     description: Calculates price change, highest price, lowest price, and average volume using stored historical candles from MongoDB.
 *     tags:
 *       - Historical Analysis
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *         example: BTCUSDT
 *       - in: query
 *         name: interval
 *         required: false
 *         schema:
 *           type: string
 *           default: 1h
 *         description: Candlestick interval to analyze
 *         example: 1h
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 100
 *         description: Number of recent candles to analyze
 *         example: 100
 *     responses:
 *       200:
 *         description: Historical market analysis completed successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Failed to analyze historical market data
 */

router.get("/:symbol", protect, getHistoricalAnalysis);

module.exports = router;
