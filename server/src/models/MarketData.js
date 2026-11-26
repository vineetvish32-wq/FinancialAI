const mongoose = require("mongoose");

const marketDataSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
      
    assetType: {
      type: String,
      required: true,
      enum: ["Crypto", "Commodity"],
    },

    timestamp: {
      type: Date,
      required: true,
    },

    open: {
      type: Number,
      required: true,
    },

    high: {
      type: Number,
      required: true,
    },

    low: {
      type: Number,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    volume: {
      type: Number,
      required: true,
    },

    previousClose: {
      type: Number,
    },

    change: {
      type: Number,
    },

    changePercent: {
      type: Number,
    },

    retrievedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

marketDataSchema.index({ symbol: 1, timestamp: -1 });

const MarketData = mongoose.model("MarketData", marketDataSchema);

module.exports = MarketData;
