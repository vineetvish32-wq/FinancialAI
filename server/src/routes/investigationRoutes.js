const express = require("express");

const {
  investigateMarketController,
} = require("../controllers/investigationController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @swagger
 * /api/investigations/query:
 *   post:
 *     summary: Investigate a market-related question
 *     description: Accepts a natural-language market question for investigation.
 *     tags:
 *       - Investigations
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - question
 *             properties:
 *               question:
 *                 type: string
 *                 example: Why did BTC price move recently?
 *     responses:
 *       200:
 *         description: Investigation completed successfully
 *       401:
 *         description: Authentication required or token invalid
 *       500:
 *         description: Investigation request failed
 */

router.post("/query", protect, investigateMarketController);

module.exports = router;
