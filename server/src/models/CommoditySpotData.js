const mongoose = require("mongoose");

const commoditySpotDataSchema = new mongoose.Schema(
    {
        symbol: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
        },

        assetType: {
            type: String,
            enum: ["Commodity"],
            default: "Commodity",
        },

        price: {
            type: Number,
            required: true,
        },

        timestamp: {
            type: Date,
            required: true,
        },

        unit: {
            type: String,
            default: "USD",
        },

        nominal: {
            type: String,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

commoditySpotDataSchema.index({
    symbol: 1,
    timestamp: -1,
});

module.exports = mongoose.model(
    "CommoditySpotData",
    commoditySpotDataSchema
);