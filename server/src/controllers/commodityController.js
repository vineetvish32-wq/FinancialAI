
const {
    getCommodityHistoricalData,
    getCommoditySpotData,
} = require("../services/commodityProviderService");

const {
    saveCommodityHistoricalData,
    getLatestCommodityHistoricalData,
} = require("../services/commodityHistoricalService");

const {
    saveCommoditySpotData,
    getLatestCommoditySpotData,
} = require("../services/commoditySpotService");


const getCommodityHistorical = async (req, res) => {
    try {
        const { symbol } = req.params;
        const { interval = "daily" } = req.query;

        const data = await getCommodityHistoricalData(symbol, interval);

        console.log("Historical commodity metadata:", {
            symbol: data.symbol,
            interval: data.interval,
            unit: data.unit,
            nominal: data.nominal,
            firstRecord: data.data[0],
        });

        const storageResult = await saveCommodityHistoricalData(data);

        return res.status(200).json({
            success: true,
            data,
            storage: storageResult,
            source: "Alpha Vantage",
            cached: false,
        });

    } catch (error) {
        console.error("Historical commodity request failed.");

        return res.status(500).json({
            success: false,
            message: "Failed to fetch commodity historical data. Please try again later.",
        });
    }
};


const getCommoditySpot = async (req, res) => {
    try {
        const { symbol } = req.params;

        let data;
        let source;
        let cached;

        try {
            data = await getCommoditySpotData(symbol);

            await saveCommoditySpotData(data);

            source = "Alpha Vantage";
            cached = false;

        } catch (providerError) {
            console.warn(`Commodity provider unavailable for ${symbol}.`);

            data = await getLatestCommoditySpotData(symbol);

            if (!data) {
                throw new Error("Commodity spot data unavailable.");
            }

            source = "MongoDB cache";
            cached = true;
        }

        return res.status(200).json({
            success: true,
            data,
            source,
            cached,
        });

    } catch (error) {
        console.error("Commodity spot request failed.");

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve commodity spot data. Please try again later.",
        });
    }
};


const getLatestCommodityHistorical = async (req, res) => {
    try {
        const { symbol } = req.params;
        const normalizedSymbol = symbol.trim().toUpperCase();

        const data = await getLatestCommodityHistoricalData(normalizedSymbol);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "No saved historical data found for this commodity.",
            });
        }

        const unitBySymbol = {
            GOLD: "USD / troy ounce",
            SILVER: "USD / troy ounce",
            WTI: "USD / barrel",
        };

        return res.status(200).json({
            success: true,
            data: {
                symbol: data.symbol,
                assetType: data.assetType,
                interval: data.interval,
                price: data.close,
                timestamp: data.timestamp,
                nominal: data.nominal,
                unit: unitBySymbol[normalizedSymbol] || null,
            },
            source: "MongoDB",
            cached: true,
        });

    } catch (error) {
        console.error("Latest commodity historical data request failed.");

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve saved commodity data.",
        });
    }
};


module.exports = {
    getCommodityHistorical,
    getCommoditySpot,
    getLatestCommodityHistorical,
};
