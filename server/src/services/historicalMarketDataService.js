const HistoricalMarketData = require("../models/HistoricalMarketData");
const binanceProvider = require("../providers/crypto/binanceProvider");

const {
    getCommodityHistoricalData,
} = require("./commodityProviderService");

const {
    saveCommodityHistoricalData,
} = require("./commodityHistoricalService");

const COMMODITY_SYMBOLS = ["GOLD", "SILVER", "WTI"];

async function fetchAndSaveHistoricalMarketData(
    symbol,
    interval = "1h",
    limit = 100
) {
    const normalizedSymbol = symbol.toUpperCase();

    // 1. Route commodities to Alpha Vantage.
    if (COMMODITY_SYMBOLS.includes(normalizedSymbol)) {
        const commodityData = await getCommodityHistoricalData(
            normalizedSymbol,
            interval
        );

        // 2. Save using the existing commodity service.
        await saveCommodityHistoricalData(commodityData);

        // 3. Retrieve the latest stored commodity observations.
        const savedData = await HistoricalMarketData.find({
            symbol: normalizedSymbol,
            assetType: "Commodity",
            interval,
        })
            .sort({ timestamp: -1 })
            .limit(Number(limit));

        // Return records in chronological order.
        return savedData.reverse();
    }

    // 4. Route crypto assets to Binance.
    const klines = await binanceProvider.getKlines(
        normalizedSymbol,
        interval,
        limit
    );

    // 5. Convert Binance arrays into OHLCV objects.
    const historicalData = klines.map((kline) => ({
        symbol: normalizedSymbol,
        assetType: "Crypto",
        interval,
        timestamp: new Date(kline[0]),
        open: Number(kline[1]),
        high: Number(kline[2]),
        low: Number(kline[3]),
        close: Number(kline[4]),
        volume: Number(kline[5]),
        closeTime: new Date(kline[6]),
    }));

    // 6. Update existing candles or insert new ones.
    const operations = historicalData.map((candle) => ({
        updateOne: {
            filter: {
                symbol: candle.symbol,
                interval: candle.interval,
                timestamp: candle.timestamp,
            },
            update: {
                $set: candle,
            },
            upsert: true,
        },
    }));

    if (operations.length > 0) {
        await HistoricalMarketData.bulkWrite(operations);
    }

    // 7. Return stored crypto candles.
    const timestamps = historicalData.map(
        (candle) => candle.timestamp
    );

    const savedData = await HistoricalMarketData.find({
        symbol: normalizedSymbol,
        assetType: "Crypto",
        interval,
        timestamp: { $in: timestamps },
    }).sort({ timestamp: 1 });

    return savedData;
}

module.exports = {
    fetchAndSaveHistoricalMarketData,
};
