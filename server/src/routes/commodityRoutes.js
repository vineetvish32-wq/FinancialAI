
const express = require("express");

const {
    getCommodityHistorical,
    getCommoditySpot,
    getLatestCommodityHistorical,
} = require("../controllers/commodityController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/commodities/historical/{symbol}:
 *   get:
 *     summary: Get historical commodity data
 *     tags: [Commodities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *         description: Alpha Vantage commodity function
 *       - in: query
 *         name: interval
 *         required: false
 *         schema:
 *           type: string
 *           default: daily
 *         description: Requested data interval
 *     responses:
 *       200:
 *         description: Historical commodity data
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Failed to fetch commodity data
 */
router.get("/historical/:symbol", protect, getCommodityHistorical);

/**
 * @swagger
 * /api/commodities/latest/{symbol}:
 *   get:
 *     summary: Get latest saved commodity price
 *     description: Retrieves the latest daily commodity price from MongoDB without calling Alpha Vantage.
 *     tags: [Commodities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *         description: Commodity symbol (for example WTI)
 *     responses:
 *       200:
 *         description: Latest saved commodity price
 *       401:
 *         description: Authentication required or token invalid
 *       404:
 *         description: No saved historical data found
 *       500:
 *         description: Unable to retrieve saved commodity data
 */
router.get("/latest/:symbol", protect, getLatestCommodityHistorical);

/**
 * @swagger
 * /api/commodities/spot/{symbol}:
 *   get:
 *     summary: Get Gold or Silver spot price
 *     tags: [Commodities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *           enum: [GOLD, SILVER]
 *         description: Commodity symbol
 *     responses:
 *       200:
 *         description: Current Gold or Silver spot price
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Failed to fetch spot price
 */
router.get("/spot/:symbol", protect, getCommoditySpot);

module.exports = router;
