
const express = require("express");

const {
    getHistoricalMarketData,
} = require("../controllers/historicalMarketDataController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/historical-market-data/{symbol}:
 *   get:
 *     summary: Get historical market data for a crypto symbol
 *     description: Fetches historical candlestick data from Binance and saves it to MongoDB.
 *     tags:
 *       - Historical Market Data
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
 *         description: Candlestick interval
 *         example: 1h
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 100
 *         description: Number of historical candles to fetch
 *         example: 5
 *     responses:
 *       200:
 *         description: Historical market data fetched and saved successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Failed to fetch historical market data
 */

router.get("/:symbol", protect, getHistoricalMarketData);

module.exports = router;
