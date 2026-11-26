const MarketData = require("../models/MarketData");
const binanceProvider = require("../providers/crypto/binanceProvider");

async function fetchAndSaveMarketData(symbol) {
    const data = await binanceProvider.get24HourTicker(symbol);

    const marketData = await MarketData.create({
        symbol: data.symbol,
        assetType: "Crypto",
        timestamp: new Date(data.closeTime),
        open: Number(data.openPrice),
        high: Number(data.highPrice),
        low: Number(data.lowPrice),
        price: Number(data.lastPrice),
        volume: Number(data.volume),
        previousClose: Number(data.prevClosePrice),
        change: Number(data.priceChange),
        changePercent: Number(data.priceChangePercent),
    });

    return marketData;
}

module.exports = {
    fetchAndSaveMarketData,
};  