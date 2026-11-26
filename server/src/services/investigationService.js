
const {
  understandQuestion,
} = require("./questionUnderstandingService");

const {
  getInvestigationMarketData,
} = require("./investigationMarketDataService");

const {
  buildInvestigationEvidence,
} = require("./investigationEvidenceService");

const {
  getMarketNews,
} = require("./newsProviderService");

const {
  saveMarketNewsAsEvents,
  getMarketEvents,
} = require("./marketEventService");

const {
  getPriceMovementDate,
  correlateEventsWithMovement,
} = require("./eventCorrelationService");

const {
  getMarketEventsFromGraph,
} = require("./neo4jGraphService");

const {
  buildFinalInvestigationEvidence,
} = require("./finalInvestigationEvidenceService");

const {
  generateInvestigationExplanation,
} = require("./aiInvestigationService");

// Convert Mongoose documents into normal JavaScript objects.
const normalizeEvent = (event) => {
  const plainEvent =
    typeof event.toObject === "function"
      ? event.toObject()
      : { ...event };

  return {
    ...plainEvent,
    mongoId: String(
      plainEvent.mongoId || plainEvent._id || ""
    ),
  };
};

// Combine MongoDB and Neo4j events without duplicates.
// MongoDB records are preferred because they contain embeddings.
const mergeMarketEvents = (mongoEvents, graphEvents) => {
  const eventMap = new Map();

  for (const item of mongoEvents) {
    const event = normalizeEvent(item);

    const key =
      event.mongoId ||
      event.url ||
      event.title;

    if (key) {
      eventMap.set(key, event);
    }
  }

  for (const item of graphEvents) {
    const event = normalizeEvent(item);

    const key =
      event.mongoId ||
      event.url ||
      event.title;

    if (key && !eventMap.has(key)) {
      eventMap.set(key, event);
    }
  }

  return [...eventMap.values()];
};

// Main investigation workflow.
const investigateMarket = async (question) => {
  // 1. Validate the user's question.
  if (
    typeof question !== "string" ||
    !question.trim()
  ) {
    throw new Error(
      "Please provide a valid investigation question"
    );
  }

  const cleanQuestion = question.trim();

  console.log("Investigation started:", cleanQuestion);

  // 2. Understand the question.
  const understanding = understandQuestion(cleanQuestion);

  if (!understanding.asset) {
    throw new Error(
      "Could not identify a supported asset. Try BTC, Bitcoin, Gold, Silver, or WTI."
    );
  }

  if (understanding.intent !== "price_movement") {
    throw new Error(
      "Currently, FinancialAI supports price movement investigations."
    );
  }

  console.log("Question understanding:", understanding);

  // 3. Retrieve historical market data.
  const marketData = await getInvestigationMarketData(
    understanding.asset,
    understanding.assetType,
    31
  );

  console.log("Historical market data retrieved:", {
    asset: marketData.asset,
    count: marketData.count,
    interval: marketData.interval,
  });

  // 4. Analyze market data and calculate evidence.
  const marketEvidence = buildInvestigationEvidence(
    marketData
  );

  console.log("Market evidence generated:", {
    priceChangePercent: marketEvidence.priceChangePercent,
    isMovementAnomalous: marketEvidence.isMovementAnomalous,
    unusuallyHighVolumeCount:
      marketEvidence.volumeAnalysis.unusuallyHighVolumeCount,
  });

  // 5. Find the date of the largest price movement.
  const movementDate = getPriceMovementDate(marketData);

  // Retrieve news from two days before to two days after.
  const startDate = new Date(
    movementDate.getTime() - 2 * 24 * 60 * 60 * 1000
  );

  const endDate = new Date(
    movementDate.getTime() + 2 * 24 * 60 * 60 * 1000
  );

  console.log("News investigation window:", {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  });

  // 6. Retrieve related news from Marketaux.
  const articles = await getMarketNews(
    understanding.asset,
    startDate,
    endDate
  );

  console.log("Market news retrieved:", articles.length);

  // 7. Save news events in MongoDB and sync them to Neo4j.
  const savedEvents = await saveMarketNewsAsEvents(
    articles,
    understanding.asset,
    understanding.assetType
  );

  console.log("Market events processed:", savedEvents.length);

  // 8. Retrieve events from MongoDB.
  const mongoEvents = await getMarketEvents(
    understanding.asset,
    startDate,
    endDate
  );

  console.log("MongoDB events retrieved:", mongoEvents.length);

  // 9. Retrieve related events from Neo4j.
  const graphEvents = await getMarketEventsFromGraph({
    asset: understanding.asset,
    startDate,
    endDate,
    limit: 100,
  });

  console.log("Neo4j events retrieved:", graphEvents.length);

  // 10. Merge MongoDB and Neo4j events.
  const allEvents = mergeMarketEvents(
    mongoEvents,
    graphEvents
  );

  console.log("Unique investigation events:", allEvents.length);

  // 11. Rank events using semantic similarity and time proximity.
  const correlatedEvents = await correlateEventsWithMovement(
    allEvents,
    marketData
  );

  console.log("Correlated events:", correlatedEvents.length);

  // 12. Prepare final evidence for the AI.
  const finalEvidence = buildFinalInvestigationEvidence(
    marketEvidence,
    correlatedEvents
  );

  // 13. Generate the investigation explanation.
  const explanation = await generateInvestigationExplanation({
    question: cleanQuestion,
    understanding,
    finalEvidence,
  });

  console.log("Investigation completed:", understanding.asset);

  // 14. Return the investigation result.
  return {
    status: "investigation_completed",
    question: cleanQuestion,
    understanding,
    marketData,
    evidence: marketEvidence,
    correlatedEvents,
    finalEvidence,
    explanation,
  };
};

module.exports = {
  investigateMarket,
};
