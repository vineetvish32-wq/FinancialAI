const commodityProviderCatalog = require("../config/commodityProviderCatalog");

const ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query";

// Shared request queue for all Alpha Vantage requests.
let requestQueue = Promise.resolve();
let lastRequestStartedAt = 0;

const delay = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const fetchAlphaVantage = async (url) => {
  const executeRequest = async () => {
    const elapsed = Date.now() - lastRequestStartedAt;
    const remainingDelay = Math.max(0, 1000 - elapsed);

    if (remainingDelay > 0) {
      await delay(remainingDelay);
    }

    lastRequestStartedAt = Date.now();

    return fetch(url);
  };

  const currentRequest = requestQueue.then(
    executeRequest,
    executeRequest
  );

  // Keep the queue usable even if a request fails.
  requestQueue = currentRequest.then(
    () => undefined,
    () => undefined
  );

  return currentRequest;
};

async function getCommodityHistoricalData(symbol, interval = "daily") {
  const normalizedSymbol = symbol.trim().toUpperCase();

  if (!normalizedSymbol) {
    throw new Error("Commodity symbol is required");
  }

  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

  if (!apiKey) {
    throw new Error("ALPHA_VANTAGE_API_KEY is not configured");
  }

  const providerConfig = commodityProviderCatalog[normalizedSymbol];

  if (!providerConfig) {
    throw new Error(`Commodity ${normalizedSymbol} is not supported`);
  }

  if (!providerConfig.intervals.includes(interval)) {
    throw new Error(
      `Interval ${interval} is not supported for ${normalizedSymbol}`
    );
  }

  const params = new URLSearchParams({
    function: providerConfig.function,
    symbol: normalizedSymbol,
    interval,
    apikey: apiKey,
  });

  const url = `${ALPHA_VANTAGE_BASE_URL}?${params.toString()}`;

  const response = await fetchAlphaVantage(url);

  if (!response.ok) {
    throw new Error(
      `Alpha Vantage request failed with status ${response.status}`
    );
  }

  const data = await response.json();

  console.log("Alpha Vantage commodity metadata:", {
    nominal: data.nominal,
    name: data.name,
    interval: data.interval,
    unit: data.unit,
  });

  if (data["Error Message"]) {
    throw new Error(data["Error Message"]);
  }

  if (data["Note"]) {
    throw new Error(data["Note"]);
  }

  if (data["Information"]) {
    throw new Error(`Alpha Vantage: ${data["Information"]}`);
  }

  if (!Array.isArray(data.data)) {
    throw new Error(
      `No historical commodity data returned for ${normalizedSymbol}`
    );
  }

  const normalizedData = data.data
    .map((item) => ({
      timestamp: new Date(item.date),
      close: Number(item.price ?? item.value),
    }))
    .filter(
      (item) =>
        !Number.isNaN(item.timestamp.getTime()) &&
        Number.isFinite(item.close)
    );

  return {
    symbol: normalizedSymbol,
    assetType: "Commodity",
    interval: data.interval || interval,
    unit: data.unit || null,
    nominal: data.nominal || null,
    data: normalizedData,
  };
}

async function getCommoditySpotData(symbol) {
  const normalizedSymbol = symbol.trim().toUpperCase();

  if (!normalizedSymbol) {
    throw new Error("Commodity symbol is required");
  }

  if (normalizedSymbol !== "GOLD" && normalizedSymbol !== "SILVER") {
    throw new Error("Spot data is only supported for GOLD and SILVER");
  }

  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

  if (!apiKey) {
    throw new Error("ALPHA_VANTAGE_API_KEY is not configured");
  }

  const params = new URLSearchParams({
    function: "GOLD_SILVER_SPOT",
    symbol: normalizedSymbol,
    apikey: apiKey,
  });

  const url = `${ALPHA_VANTAGE_BASE_URL}?${params.toString()}`;

  const response = await fetchAlphaVantage(url);

  if (!response.ok) {
    throw new Error(
      `Alpha Vantage request failed with status ${response.status}`
    );
  }

  const data = await response.json();

  if (data["Error Message"]) {
    throw new Error(data["Error Message"]);
  }

  if (data["Note"]) {
    throw new Error(data["Note"]);
  }

  if (data["Information"]) {
    throw new Error(`Alpha Vantage: ${data["Information"]}`);
  }

  if (!data.price || !data.timestamp) {
    throw new Error(
      `No spot commodity data returned for ${normalizedSymbol}`
    );
  }

  const price = Number(data.price);
  const timestamp = new Date(data.timestamp);

  if (!Number.isFinite(price) || Number.isNaN(timestamp.getTime())) {
    throw new Error(
      `Invalid spot commodity response for ${normalizedSymbol}`
    );
  }

  return {
    symbol: normalizedSymbol,
    assetType: "Commodity",
    price,
    timestamp,
    unit: "USD",
    nominal: data.nominal || null,
  };
}

module.exports = {
  getCommodityHistoricalData,
  getCommoditySpotData,
};
