const express = require("express");

const {
    detectPriceAnomalyController,
    detectVolumeAnomalyController,
    detectPriceVolumeDivergenceController,
    detectVolatilityAnomalyController,
} = require("../controllers/signalController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/signals/price-anomaly/{symbol}:
 *   get:
 *     summary: Detect price anomaly for a market symbol
 *     description: Analyzes historical price returns and detects unusual price movements using a Z-score.
 *     tags:
 *       - Market Signals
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
 *         description: Use 1h for BTCUSDT and daily for GOLD, SILVER, and WTI.
 *         schema:
 *           type: string
 *           enum: [1h, daily]
 *           default: 1h
 *         example: 1h
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 31
 *         example: 31
 *     responses:
 *       200:
 *         description: Price anomaly analysis completed successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Price anomaly detection failed
 */
router.get("/price-anomaly/:symbol", protect, detectPriceAnomalyController);

/**
 * @swagger
 * /api/signals/volume-anomaly/{symbol}:
 *   get:
 *     summary: Detect volume anomaly for a market symbol
 *     description: Analyzes historical trading volume and detects unusual volume using a Z-score. Commodity volume analysis is unavailable when volume data is missing.
 *     tags:
 *       - Market Signals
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
 *         description: Use 1h for BTCUSDT and daily for GOLD, SILVER, and WTI.
 *         schema:
 *           type: string
 *           enum: [1h, daily]
 *           default: 1h
 *         example: 1h
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 31
 *         example: 31
 *     responses:
 *       200:
 *         description: Volume anomaly analysis completed successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Volume anomaly detection failed
 */
router.get("/volume-anomaly/:symbol", protect, detectVolumeAnomalyController);

/**
 * @swagger
 * /api/signals/price-volume-divergence/{symbol}:
 *   get:
 *     summary: Detect price-volume divergence for a market symbol
 *     description: Compares the latest and previous candle price and volume changes to detect price-volume divergence.
 *     tags:
 *       - Market Signals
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
 *         description: Use 1h for BTCUSDT and daily for GOLD, SILVER, and WTI.
 *         schema:
 *           type: string
 *           enum: [1h, daily]
 *           default: 1h
 *         example: 1h
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 31
 *         example: 31
 *     responses:
 *       200:
 *         description: Price-volume divergence analysis completed successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Price-volume divergence detection failed
 */
router.get(
    "/price-volume-divergence/:symbol",
    protect,
    detectPriceVolumeDivergenceController
);

/**
 * @swagger
 * /api/signals/volatility-anomaly/{symbol}:
 *   get:
 *     summary: Detect volatility anomaly for a market symbol
 *     description: Analyzes historical price returns and detects unusually large price-return deviations using a Z-score.
 *     tags:
 *       - Market Signals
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
 *         description: Use 1h for BTCUSDT and daily for GOLD, SILVER, and WTI.
 *         schema:
 *           type: string
 *           enum: [1h, daily]
 *           default: 1h
 *         example: 1h
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 31
 *         example: 31
 *     responses:
 *       200:
 *         description: Volatility anomaly analysis completed successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Volatility anomaly detection failed
 */
router.get(
    "/volatility-anomaly/:symbol",
    protect,
    detectVolatilityAnomalyController
);

module.exports = router;
