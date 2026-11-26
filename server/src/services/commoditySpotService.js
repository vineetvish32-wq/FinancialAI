
const CommoditySpotData = require("../models/CommoditySpotData");

const saveCommoditySpotData = async (spotData) => {
    const {
        symbol,
        assetType,
        price,
        timestamp,
        unit,
        nominal
    } = spotData;

    const result = await CommoditySpotData.updateOne(
        {
            symbol,
            timestamp
        },
        {
            $setOnInsert: {
                symbol,
                assetType,
                price,
                timestamp,
                unit,
                nominal
            }
        },
        {
            upsert: true
        }
    );

    return {
        inserted: result.upsertedCount > 0
    };
};

// Retrieve the latest saved spot price for a commodity.
const getLatestCommoditySpotData = async (symbol) => {
    return CommoditySpotData.findOne({
        symbol: symbol.trim().toUpperCase()
    })
        .sort({ timestamp: -1 })
        .lean();
};

module.exports = {
    saveCommoditySpotData,
    getLatestCommoditySpotData
};
