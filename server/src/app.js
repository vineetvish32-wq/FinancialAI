const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const marketDataRoutes = require("./routes/marketDataRoutes");
const historicalMarketDataRoutes = require("./routes/historicalMarketDataRoutes");
const historicalAnalysisRoutes = require("./routes/historicalAnalysisRoutes");
const signalRoutes = require("./routes/signalRoutes");
const commodityRoutes = require("./routes/commodityRoutes");
const investigationRoutes = require("./routes/investigationRoutes");
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/market-data", marketDataRoutes);
app.use("/api/historical-market-data", historicalMarketDataRoutes);
app.use("/api/historical-analysis", historicalAnalysisRoutes);
app.use("/api/signals", signalRoutes);
app.use("/api/commodities", commodityRoutes);
app.use(
    "/api/investigations",
    investigationRoutes
);
const authRoutes = require("./routes/authRoutes");

app.use("/api/auth", authRoutes);

app.get("/api/status", (req, res) => {
  res.status(200).json({
    success: true,
    message: "FinancialAI API is running",
  });
});

module.exports = app;
