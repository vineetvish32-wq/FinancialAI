const HistoricalMarketData = require("../models/HistoricalMarketData");

const {
  fetchAndSaveHistoricalMarketData,
} = require("./historicalMarketDataService");

const FRESHNESS_LIMITS = {
  Crypto: 6 * 60 * 60 * 1000, // 6 hours
  Commodity: 72 * 60 * 60 * 1000, // 72 hours
};

// WTI daily observations may be published weekly.
// Allow up to 8 days for WTI only.
const ASSET_FRESHNESS_LIMITS = {
  WTI: 8 * 24 * 60 * 60 * 1000, // 192 hours
};

const getInvestigationMarketData = async (asset, assetType, limit = 31) => {
  const normalizedAsset = asset.trim().toUpperCase();

  const interval = assetType === "Commodity" ? "daily" : "1h";

  const query = {
    symbol: normalizedAsset,
    assetType,
    interval,
  };

  let data = await HistoricalMarketData.find(query)
    .sort({ timestamp: -1 })
    .limit(Number(limit))
    .lean();

  if (data.length === 0) {
    throw new Error(
      `No historical market data found for ${normalizedAsset} with interval ${interval}`,
    );
  }

  // The first record is the newest because the query sorts descending.
  let latestRecord = data[0];
  let latestTimestamp = new Date(latestRecord.timestamp).getTime();

  if (!Number.isFinite(latestTimestamp)) {
    throw new Error(
      `Latest market data timestamp is invalid for ${normalizedAsset}`,
    );
  }

  // Use an asset-specific limit when one exists.
  const freshnessLimitMs =
    ASSET_FRESHNESS_LIMITS[normalizedAsset] || FRESHNESS_LIMITS[assetType];

  if (!freshnessLimitMs) {
    throw new Error(
      `Unsupported asset type for freshness validation: ${assetType}`,
    );
  }

  let now = Date.now();
  let dataAgeMs = now - latestTimestamp;
  
// If market data is stale, attempt to refresh it.
if (dataAgeMs > freshnessLimitMs) {
    console.log(
        `Stale data detected for ${normalizedAsset}. Attempting refresh...`,
    );

    await fetchAndSaveHistoricalMarketData(
        normalizedAsset,
        interval,
        limit,
    );

    // Read the refreshed records from MongoDB.
    data = await HistoricalMarketData.find(query)
        .sort({ timestamp: -1 })
        .limit(Number(limit))
        .lean();

    if (data.length === 0) {
        throw new Error(
            `No historical market data found after refreshing ${normalizedAsset}`,
        );
    }

    latestRecord = data[0];
    latestTimestamp = new Date(latestRecord.timestamp).getTime();

    if (!Number.isFinite(latestTimestamp)) {
        throw new Error(
            `Latest market data timestamp is invalid for ${normalizedAsset}`,
        );
    }

    now = Date.now();
    dataAgeMs = now - latestTimestamp;
}

  // Reject data if it is still stale.
  if (dataAgeMs > freshnessLimitMs) {
    const ageHours = (dataAgeMs / (60 * 60 * 1000)).toFixed(1);
    const limitHours = (freshnessLimitMs / (60 * 60 * 1000)).toFixed(0);

    throw new Error(
      `Market data for ${normalizedAsset} is stale. ` +
        `Latest candle: ${latestRecord.timestamp}. ` +
        `Data age: ${ageHours} hours; allowed age: ${limitHours} hours.`,
    );
  }

  // Convert records to chronological order for analysis.
  const chronologicalData = data.reverse();

  return {
    asset: normalizedAsset,
    assetType,
    interval,
    count: chronologicalData.length,
    latestTimestamp: latestRecord.timestamp,
    dataAgeHours: Number((dataAgeMs / (60 * 60 * 1000)).toFixed(2)),
    data: chronologicalData,
  };
};

module.exports = {
  getInvestigationMarketData,
};
