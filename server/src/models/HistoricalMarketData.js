const mongoose = require("mongoose");

const historicalMarketDataSchema = new mongoose.Schema(
    {
     
        symbol: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
        },

        nominal: {
            type: String,
            default: null,
        },

        assetType: {
            type: String,
            required: true,
            enum: ["Crypto", "Commodity"],
        },


        interval: {
            type: String,
            required: true,
        },

        timestamp: {
            type: Date,
            required: true,
        },

        open: {
            type: Number,
        },

        high: {
            type: Number,
        },

        low: {
            type: Number,
        },

        close: {
            type: Number,
        },

        volume: {
            type: Number,
        },

        closeTime: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

historicalMarketDataSchema.index(
    {
        symbol: 1,
        interval: 1,
        timestamp: 1,
    },
    {
        unique: true,
    }
);

const HistoricalMarketData = mongoose.model(
    "HistoricalMarketData",
    historicalMarketDataSchema
);

module.exports = HistoricalMarketData;