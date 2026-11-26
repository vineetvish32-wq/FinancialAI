const { getMarketEvents } = require("./marketEventService");
const { generateEmbeddings } = require("./embeddingService");
const {
  calculateCosineSimilarity,
} = require("./cosineSimilarity");

// The Cloudflare embedding model produces 384-dimensional vectors.
const EXPECTED_EMBEDDING_DIMENSIONS = 384;

// Only consider news events within two days of the price movement.
const MAX_DISTANCE_IN_DAYS = 2;

// Return at most three relevant news events.
const MAX_RELEVANT_EVENTS = 3;

// Validate an embedding before using it.
const isValidEmbedding = (embedding) => {
  return (
    Array.isArray(embedding) &&
    embedding.length === EXPECTED_EMBEDDING_DIMENSIONS &&
    embedding.every(Number.isFinite)
  );
};

// Convert different date formats into a valid JavaScript Date.
const normalizeDate = (value) => {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

// Retrieve MongoDB events for a market period.
const getEventsForMarketPeriod = async (
  asset,
  startDate,
  endDate
) => {
  if (!asset || !startDate || !endDate) {
    throw new Error(
      "Asset, start date, and end date are required"
    );
  }

  return getMarketEvents(asset, startDate, endDate);
};

// Calculate the time difference between two dates in days.
const calculateEventDistance = (eventDate, movementDate) => {
  const eventTime = normalizeDate(eventDate);
  const movementTime = normalizeDate(movementDate);

  if (!eventTime || !movementTime) {
    return null;
  }

  const difference = Math.abs(
    movementTime.getTime() - eventTime.getTime()
  );

  return difference / (1000 * 60 * 60 * 24);
};

// Get the date associated with a market candle.
const getCandleDate = (candle) => {
  return normalizeDate(
    candle.timestamp ||
    candle.date ||
    candle.time ||
    candle.openTime
  );
};

// Find the candle with the largest percentage price movement.
const getLargestPriceMovementCandle = (candles) => {
  if (!Array.isArray(candles) || candles.length < 2) {
    throw new Error(
      "At least two market candles are required"
    );
  }

  let largestMovement = null;

  for (let i = 1; i < candles.length; i++) {
    const previousCandle = candles[i - 1];
    const currentCandle = candles[i];

    const previousClose = Number(previousCandle.close);
    const currentClose = Number(currentCandle.close);

    if (
      !Number.isFinite(previousClose) ||
      !Number.isFinite(currentClose) ||
      previousClose <= 0
    ) {
      continue;
    }

    const percentageChange =
      ((currentClose - previousClose) / previousClose) * 100;

    if (
      !largestMovement ||
      Math.abs(percentageChange) >
        Math.abs(largestMovement.percentageChange)
    ) {
      largestMovement = {
        candle: currentCandle,
        previousCandle,
        percentageChange,
      };
    }
  }

  if (!largestMovement) {
    throw new Error(
      "Unable to identify a valid price movement"
    );
  }

  return largestMovement;
};

// Get the date of the largest price movement.
const getPriceMovementDate = (marketData) => {
  const candles = marketData?.data;

  if (!Array.isArray(candles)) {
    throw new Error(
      "Market data must contain a candle data array"
    );
  }

  const movement = getLargestPriceMovementCandle(candles);
  const movementDate = getCandleDate(movement.candle);

  if (!movementDate) {
    throw new Error(
      "The largest price movement candle has an invalid date"
    );
  }

  return movementDate;
};

// Build context describing the largest market movement.
const getMovementContext = (marketData) => {
  const candles = marketData?.data;

  if (!Array.isArray(candles)) {
    throw new Error(
      "Market data must contain a candle data array"
    );
  }

  const movement = getLargestPriceMovementCandle(candles);

  const movementDate = getCandleDate(movement.candle);

  if (!movementDate) {
    throw new Error(
      "The market movement date is invalid"
    );
  }

  const direction =
    movement.percentageChange >= 0
      ? "increased"
      : "decreased";

  return {
    asset: marketData.asset || "Unknown asset",
    direction,
    percentageChange: movement.percentageChange,
    movementDate,
    candle: movement.candle,
    previousCandle: movement.previousCandle,
  };
};

// Build text representing the market movement.
// This text is used to generate an embedding.
const buildMovementText = (context) => {
  return [
    `Asset: ${context.asset}`,
    `Price movement: ${context.direction}`,
    `Percentage change: ${context.percentageChange.toFixed(4)}%`,
    "Market investigation context: cryptocurrency or commodity",
    "market conditions, economic events, market sentiment,",
    "supply and demand, institutional activity and trading volume.",
  ].join(" ");
};

// Build text representing a news event.
const buildEventText = (event) => {
  return [
    `Asset: ${event.asset || ""}`,
    `Title: ${event.title || ""}`,
    `Description: ${event.description || ""}`,
    `Source: ${event.source || ""}`,
  ].join(". ");
};

// Calculate semantic relevance between market movement and news.
const calculateEventRelevance = async (
  events,
  movementContext
) => {
  if (!Array.isArray(events) || events.length === 0) {
    return [];
  }

  const movementText = buildMovementText(movementContext);

  const movementEmbeddings = await generateEmbeddings([
    movementText,
  ]);

  const movementEmbedding = movementEmbeddings[0];

  if (!isValidEmbedding(movementEmbedding)) {
    throw new Error(
      "Invalid market movement embedding"
    );
  }

  const eventsNeedingEmbeddings = events.filter(
    (event) => !isValidEmbedding(event.embedding)
  );

  let generatedEventEmbeddings = [];

  if (eventsNeedingEmbeddings.length > 0) {
    const eventTexts = eventsNeedingEmbeddings.map(
      buildEventText
    );

    generatedEventEmbeddings =
      await generateEmbeddings(eventTexts);
  }

  let generatedIndex = 0;

  return events.map((event) => {
    let eventEmbedding;

    if (isValidEmbedding(event.embedding)) {
      eventEmbedding = event.embedding;
    } else {
      eventEmbedding =
        generatedEventEmbeddings[generatedIndex];

      generatedIndex++;

      if (!isValidEmbedding(eventEmbedding)) {
        throw new Error(
          "Invalid news event embedding"
        );
      }
    }

    const similarity = calculateCosineSimilarity(
      movementEmbedding,
      eventEmbedding
    );

    // Convert cosine similarity from -1..1 to 0..100.
    const relevanceScore = Math.max(
      0,
      Math.min(100, ((similarity + 1) / 2) * 100)
    );

    return {
      ...event,
      semanticSimilarity: similarity,
      relevanceScore,
    };
  });
};

// Add time-based and combined relevance scores.
const enrichEventsWithDistance = async (
  events,
  movementContext,
  maxDistanceInDays = MAX_DISTANCE_IN_DAYS
) => {
  const eventsWithinTimeRange = events
    .map((event) => {
      const distanceInDays = calculateEventDistance(
        event.eventDate,
        movementContext.movementDate
      );

      return {
        ...event,
        distanceInDays,
      };
    })
    .filter(
      (event) =>
        event.distanceInDays !== null &&
        event.distanceInDays <= maxDistanceInDays
    );

  if (eventsWithinTimeRange.length === 0) {
    return [];
  }

  const relevantEvents = await calculateEventRelevance(
    eventsWithinTimeRange,
    movementContext
  );

  return relevantEvents.map((event) => {
    const timeScore =
      100 *
      (1 - event.distanceInDays / maxDistanceInDays);

    // Semantic relevance: 70%
    // Time proximity: 30%
    const combinedScore =
      event.relevanceScore * 0.7 +
      timeScore * 0.3;

    return {
      ...event,
      timeScore,
      combinedScore,
    };
  });
};

// Select the highest-ranked news events.
const selectRelevantEvents = (
  events,
  maxEvents = MAX_RELEVANT_EVENTS
) => {
  return events
    .filter(
      (event) =>
        event.distanceInDays <= MAX_DISTANCE_IN_DAYS
    )
    .sort(
      (a, b) => b.combinedScore - a.combinedScore
    )
    .slice(0, maxEvents);
};

// Main function used by investigationService.js.
const correlateEventsWithMovement = async (
  events,
  marketData
) => {
  if (!Array.isArray(events)) {
    throw new Error(
      "Investigation events must be an array"
    );
  }

  if (events.length === 0) {
    return [];
  }

  const movementContext = getMovementContext(marketData);

  const enrichedEvents = await enrichEventsWithDistance(
    events,
    movementContext
  );

  const correlatedEvents = selectRelevantEvents(
    enrichedEvents
  );

  return correlatedEvents;
};

module.exports = {
  getEventsForMarketPeriod,
  getPriceMovementDate,
  correlateEventsWithMovement,
};
