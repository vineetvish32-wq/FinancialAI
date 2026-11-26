const HistoricalMarketData = require("../models/HistoricalMarketData");

const saveCommodityHistoricalData = async (commodityData) => {
    const { symbol, nominal, assetType, interval, data } = commodityData;

    const documents = data.map((item) => ({
        symbol,
        nominal,
        assetType,
        interval,
        timestamp: item.timestamp,
        close: item.close,
    }));

    const operations = documents.map((document) => ({
        updateOne: {
            filter: {
                symbol: document.symbol,
                interval: document.interval,
                timestamp: document.timestamp,
            },
            update: {
                $setOnInsert: document,
            },
            upsert: true,
        },
    }));

    if (operations.length === 0) {
        return {
            insertedCount: 0,
        };
    }

    const result = await HistoricalMarketData.bulkWrite(operations);

    return {
        insertedCount: result.upsertedCount,
    };
};

// Retrieve the latest saved historical commodity price.
const getLatestCommodityHistoricalData = async (symbol) => {
    return HistoricalMarketData.findOne({
        symbol: symbol.trim().toUpperCase(),
        assetType: "Commodity",
        interval: "daily",
    })
        .sort({ timestamp: -1 })
        .select("symbol nominal assetType interval timestamp close")
        .lean();
};

module.exports = {
    saveCommodityHistoricalData,
    getLatestCommodityHistoricalData,
};
