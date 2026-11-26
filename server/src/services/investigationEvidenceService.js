const calculateReturns = (prices) => {
  const returns = [];

  for (let i = 1; i < prices.length; i++) {
    const previousPrice = prices[i - 1];
    const currentPrice = prices[i];

    if (previousPrice === 0) {
      continue;
    }

    const returnValue = (currentPrice - previousPrice) / previousPrice;

    returns.push(returnValue);
  }

  return returns;
};

const calculateAverageReturn = (returns) => {
  if (returns.length === 0) {
    return 0;
  }

  const total = returns.reduce((sum, value) => sum + value, 0);

  return total / returns.length;
};

const calculateVariance = (returns, averageReturn) => {
  if (returns.length === 0) {
    return 0;
  }

  const squaredDifferences = returns.map((value) =>
    Math.pow(value - averageReturn, 2),
  );

  const totalSquaredDifference = squaredDifferences.reduce(
    (sum, value) => sum + value,
    0,
  );

  return totalSquaredDifference / returns.length;
};

const calculateStandardDeviation = (variance) => {
  return Math.sqrt(variance);
};

const calculateHistoricalVolatility = (
  standardDeviation,
  interval,
  assetType,
) => {
  let periodsPerYear;

  if (interval === "daily") {
    periodsPerYear = assetType === "Crypto" ? 365 : 252;
  } else if (interval === "1h") {
    periodsPerYear = assetType === "Crypto" ? 24 * 365 : 24 * 252;
  } else {
    periodsPerYear = 252;
  }

  return standardDeviation * Math.sqrt(periodsPerYear);
};

const calculateZScore = (latestReturn, averageReturn, standardDeviation) => {
  if (standardDeviation === 0) {
    return 0;
  }

  return (latestReturn - averageReturn) / standardDeviation;
};



const buildInvestigationEvidence = (marketData) => {
  if (
    !marketData ||
    !Array.isArray(marketData.data) ||
    marketData.data.length < 2
  ) {
    throw new Error("At least 2 historical market records are required");
  }

  const RETURN_Z_SCORE_THRESHOLD = 2;
  const VOLUME_Z_SCORE_THRESHOLD = 2;

  // 1. Sort candles from oldest to newest
  const data = [...marketData.data].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp),
  );

  // 2. Keep candles with valid closing prices
  const validCandles = data.filter(
    (item) =>
      item.close !== null &&
      item.close !== undefined &&
      Number.isFinite(Number(item.close)),
  );

  const prices = validCandles.map((item) => Number(item.close));

  if (prices.length < 2) {
    throw new Error("At least 2 valid closing prices are required");
  }

  // 3. Calculate the overall price movement
  const firstPrice = prices[0];
  const latestPrice = prices[prices.length - 1];

  const priceChange = latestPrice - firstPrice;

  const priceChangePercent =
    firstPrice !== 0
      ? (priceChange / firstPrice) * 100
      : 0;

  // 4. Calculate returns and keep each return connected to its candle
  const returnObservations = [];

  for (let i = 1; i < validCandles.length; i++) {
    const previousPrice = Number(validCandles[i - 1].close);
    const currentPrice = Number(validCandles[i].close);

    if (previousPrice === 0) {
      continue;
    }

    const returnValue =
      (currentPrice - previousPrice) / previousPrice;

    returnObservations.push({
      timestamp: validCandles[i].timestamp,
      previousClose: previousPrice,
      close: currentPrice,
      returnValue,
    });
  }

  if (returnObservations.length === 0) {
    throw new Error("Unable to calculate valid market returns");
  }

  const returns = returnObservations.map(
    (item) => item.returnValue,
  );

  // 5. Calculate average return and standard deviation
  const averageReturn = calculateAverageReturn(returns);

  const variance = calculateVariance(returns, averageReturn);

  const standardDeviation =
    calculateStandardDeviation(variance);

  // 6. Calculate a Z-score for every return
  // This identifies individual unusual price movements.
  const candleReturnAnalysis = returnObservations.map(
    (item) => {
      const zScore =
        standardDeviation > 0
          ? (item.returnValue - averageReturn) /
            standardDeviation
          : 0;

      const absoluteZScore = Math.abs(zScore);

      return {
        timestamp: item.timestamp,
        previousClose: item.previousClose,
        close: item.close,
        returnValue: item.returnValue,
        returnPercent: item.returnValue * 100,
        zScore,
        absoluteZScore,
        isAnomalous:
          absoluteZScore >= RETURN_Z_SCORE_THRESHOLD,
      };
    },
  );

  // 7. Find the largest absolute price movement
  let largestMovementIndex = 0;

  for (let i = 1; i < returns.length; i++) {
    if (
      Math.abs(returns[i]) >
      Math.abs(returns[largestMovementIndex])
    ) {
      largestMovementIndex = i;
    }
  }

  const movementReturn = returns[largestMovementIndex];

  const movementDate =
    returnObservations[largestMovementIndex].timestamp;

  const movementZScore =
    candleReturnAnalysis[largestMovementIndex].zScore;

  const absoluteMovementZScore = Math.abs(movementZScore);

  const isMovementAnomalous =
    absoluteMovementZScore >= RETURN_Z_SCORE_THRESHOLD;

  // 8. Calculate annualized historical volatility
  const historicalVolatility = calculateHistoricalVolatility(
    standardDeviation,
    marketData.interval,
    marketData.assetType,
  );

  // 9. Calculate latest-return anomaly metrics
  const latestReturn = returns[returns.length - 1];

  const latestReturnAnalysis =
    candleReturnAnalysis[candleReturnAnalysis.length - 1];

  const zScore = latestReturnAnalysis.zScore;

  const absoluteZScore = Math.abs(zScore);

  const isAnomalous =
    absoluteZScore >= RETURN_Z_SCORE_THRESHOLD;

  // 10. Calculate volume statistics using valid volume values
  const volumeObservations = validCandles
    .filter(
      (item) =>
        item.volume !== null &&
        item.volume !== undefined &&
        Number.isFinite(Number(item.volume)) &&
        Number(item.volume) >= 0,
    )
    .map((item) => ({
      timestamp: item.timestamp,
      volume: Number(item.volume),
    }));

  let volumeAnalysis;

  if (volumeObservations.length > 0) {
    const volumeValues = volumeObservations.map(
      (item) => item.volume,
    );

    const averageVolume =
      volumeValues.reduce((sum, volume) => sum + volume, 0) /
      volumeValues.length;

    const volumeVariance =
      volumeValues.reduce(
        (sum, volume) =>
          sum + (volume - averageVolume) ** 2,
        0,
      ) / volumeValues.length;

    const volumeStandardDeviation = Math.sqrt(volumeVariance);

    const analyzedVolumes = volumeObservations.map((item) => {
      const volumeZScore =
        volumeStandardDeviation > 0
          ? (item.volume - averageVolume) /
            volumeStandardDeviation
          : 0;

      const absoluteVolumeZScore = Math.abs(volumeZScore);

      return {
        timestamp: item.timestamp,
        volume: item.volume,
        volumeZScore,
        absoluteVolumeZScore,
        isUnusuallyHigh:
          volumeZScore >= VOLUME_Z_SCORE_THRESHOLD,
      };
    });

    volumeAnalysis = {
      method: "Z-score against the average volume in this investigation period",
      threshold: VOLUME_Z_SCORE_THRESHOLD,
      observationCount: volumeObservations.length,
      averageVolume,
      standardDeviation: volumeStandardDeviation,
      unusuallyHighVolumeCount: analyzedVolumes.filter(
        (item) => item.isUnusuallyHigh,
      ).length,
      observations: analyzedVolumes,
      limitation:
        "This is an in-sample statistical signal. It does not establish the cause of a price movement.",
    };
  } else {
    volumeAnalysis = {
      method: "Not calculated",
      threshold: VOLUME_Z_SCORE_THRESHOLD,
      observationCount: 0,
      averageVolume: null,
      standardDeviation: null,
      unusuallyHighVolumeCount: 0,
      observations: [],
      limitation: "No valid volume values were supplied.",
    };
  }

  // 11. Return the evidence for the investigation and AI explanation
  return {
    asset: marketData.asset,
    assetType: marketData.assetType,
    interval: marketData.interval,

    periodStart: validCandles[0].timestamp,
    periodEnd: validCandles[validCandles.length - 1].timestamp,

    firstPrice,
    latestPrice,
    priceChange,
    priceChangePercent,

    averageReturn,
    standardDeviation,
    historicalVolatility,

    latestReturn,
    zScore,
    absoluteZScore,
    isAnomalous,

    movementReturn,
    movementDate,
    movementZScore,
    absoluteMovementZScore,
    isMovementAnomalous,

    returnAnomalyThreshold: RETURN_Z_SCORE_THRESHOLD,
    candleReturnAnalysis,

    volumeAnalysis,

    observationCount: prices.length,
    returnObservationCount: returns.length,
  };
};

module.exports = {
  buildInvestigationEvidence,
};
