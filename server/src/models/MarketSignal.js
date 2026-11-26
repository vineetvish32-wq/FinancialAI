const mongoose = require("mongoose");

const marketSignalSchema = new mongoose.Schema(
    {
        symbol: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
        },

        assetType: {
            type: String,
            enum: ["Crypto", "Commodity"],
            required: true,
        },

        signalType: {
            type: String,
            enum: [
                "price_anomaly",
                "volume_anomaly",
                "price_volume_divergence",
                "volatility_anomaly",
            ],
            required: true,
        },

        severity: {
            type: String,
            enum: ["low", "medium", "high", "critical"],
            required: true,
        },

        status: {
            type: String,
            enum: ["open", "investigating", "resolved", "dismissed"],
            default: "open",
        },

        interval: {
            type: String,
            required: true,
        },

        description: {
            type: String,
            required: true,
        },

        evidence: {
            metric: {
                type: String,
                required: true,
            },

            observedValue: {
                type: Number,
                required: true,
            },

            baselineValue: {
                type: Number,
                required: true,
            },

            deviationPercent: {
                type: Number,
                required: true,
            },
        },

        detectedAt: {
            type: Date,
            default: Date.now,
        },

        periodStart: {
            type: Date,
            required: true,
        },

        periodEnd: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Find a symbol's signals, newest first
marketSignalSchema.index({
    symbol: 1,
    detectedAt: -1,
});

// Filter signals by type and detection time
marketSignalSchema.index({
    signalType: 1,
    detectedAt: -1,
});

module.exports = mongoose.model(
    "MarketSignal",
    marketSignalSchema
);