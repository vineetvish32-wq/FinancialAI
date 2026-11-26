const HistoricalMarketData = require("../models/HistoricalMarketData");

async function analyzeHistoricalMarketData(
  symbol,
  interval = "1h",
  limit = 100,
) {
  const normalizedSymbol = symbol.toUpperCase();

  // 1. Get the most recent historical candles
  const candles = await HistoricalMarketData.find({
    symbol: normalizedSymbol,
    interval,
  })
    .sort({ timestamp: -1 })
    .limit(limit);

  // 2. Check whether data exists
  if (candles.length === 0) {
    throw new Error(
      `No historical data found for ${normalizedSymbol} (${interval})`,
    );
  }

  // 3. Reverse candles into chronological order
  candles.reverse();

  // 4. Get the first candle's open and last candle's close
  const firstCandle = candles[0];
  const lastCandle = candles[candles.length - 1];

  const startingPrice = firstCandle.open;
  const endingPrice = lastCandle.close;

  // 5. Calculate overall price change
  const priceChange = endingPrice - startingPrice;

  const priceChangePercent =
    startingPrice !== 0 ? (priceChange / startingPrice) * 100 : 0;

  // 6. Calculate highest and lowest prices
  const highestPrice = Math.max(...candles.map((candle) => candle.high));

  const lowestPrice = Math.min(...candles.map((candle) => candle.low));

  // 7. Calculate average trading volume
  const totalVolume = candles.reduce(
    (total, candle) => total + candle.volume,
    0,
  );

  const averageVolume = totalVolume / candles.length;

  // 8. Calculate candle-to-candle percentage returns
  const returns = [];

  for (let i = 1; i < candles.length; i++) {
    const previousClose = candles[i - 1].close;
    const currentClose = candles[i].close;

    if (previousClose > 0) {
      const percentageReturn =
        ((currentClose - previousClose) / previousClose) * 100;

      returns.push(percentageReturn);
    }
  }

  // 9. Calculate average return
  const averageReturn =
    returns.length > 0
      ? returns.reduce((total, value) => total + value, 0) / returns.length
      : null;

  // 10. Calculate historical volatility (standard deviation)
  const variance =
    returns.length > 0
      ? returns.reduce(
          (total, value) => total + Math.pow(value - averageReturn, 2),
          0,
        ) / returns.length
      : null;

  const historicalVolatility = variance !== null ? Math.sqrt(variance) : null;

  // 11. Return the analysis summary
  return {
    symbol: normalizedSymbol,
    interval,
    candleCount: candles.length,

    startingPrice,
    endingPrice,

    priceChange,
    priceChangePercent,

    highestPrice,
    lowestPrice,

    averageVolume,

    averageReturn,
    historicalVolatility,
    returnCount: returns.length,
  };
}

module.exports = {
  analyzeHistoricalMarketData,
};
