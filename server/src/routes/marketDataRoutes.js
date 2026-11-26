
const express = require("express");

const {
    getMarketData,
} = require("../controllers/marketDataController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/market-data/{symbol}:
 *   get:
 *     summary: Get current market data for a crypto symbol
 *     description: Fetches 24-hour market data from Binance and saves it to MongoDB.
 *     tags:
 *       - Market Data
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *         example: BTCUSDT
 *     responses:
 *       200:
 *         description: Market data fetched and saved successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Failed to fetch market data
 */

router.get("/:symbol", protect, getMarketData);

module.exports = router;
