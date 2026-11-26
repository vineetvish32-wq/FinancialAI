const neo4j = require("neo4j-driver");
const { createNeo4jDriver } = require("../../config/neo4j");

let driver;

const getDriver = () => {
  if (!driver) {
    driver = createNeo4jDriver();
  }

  return driver;
};

// Create or update an Asset node, a MarketEvent node,
// and the relationship connecting them.
const syncMarketEventToGraph = async (marketEvent) => {
  if (!marketEvent) {
    throw new Error("Market event is required");
  }

  const mongoId = String(
    marketEvent.mongoId || marketEvent._id || ""
  ).trim();

  const asset = String(marketEvent.asset || "")
    .trim()
    .toUpperCase();

  const title = String(marketEvent.title || "").trim();

  const eventDate = marketEvent.eventDate
    ? new Date(marketEvent.eventDate).toISOString()
    : null;

  if (!mongoId || !asset || !title || !eventDate) {
    throw new Error(
      "Market event must contain mongoId, asset, title, and a valid eventDate"
    );
  }

  const session = getDriver().session();

  try {
    await session.run(
      `
      MERGE (a:Asset {symbol: $asset})
      SET a.updatedAt = datetime()

      MERGE (e:MarketEvent {mongoId: $mongoId})
      SET
        e.title = $title,
        e.description = $description,
        e.source = $source,
        e.url = $url,
        e.eventDate = $eventDate,
        e.asset = $asset,
        e.updatedAt = datetime()

      MERGE (a)-[:HAS_EVENT]->(e)

      RETURN a.symbol AS asset, e.mongoId AS mongoId
      `,
      {
        asset,
        mongoId,
        title,
        description: String(marketEvent.description || ""),
        source: String(marketEvent.source || ""),
        url: String(marketEvent.url || ""),
        eventDate,
      }
    );

    return {
      success: true,
      mongoId,
      asset,
    };
  } finally {
    await session.close();
  }
};

// Retrieve market events connected to an asset in a date range.
const getMarketEventsFromGraph = async ({
  asset,
  startDate,
  endDate,
  limit = 20,
}) => {
  if (!asset || !startDate || !endDate) {
    throw new Error(
      "Asset, start date, and end date are required"
    );
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    throw new Error("Invalid date range");
  }

  const safeLimit = Math.min(
    100,
    Math.max(1, Math.floor(Number(limit) || 20))
  );

  const session = getDriver().session();

  try {
    const result = await session.run(
      `
      MATCH (a:Asset {symbol: $asset})-[:HAS_EVENT]->
            (e:MarketEvent)
      WHERE e.eventDate >= $startDate
        AND e.eventDate <= $endDate
        AND e.mongoId <> "test-market-event-001"
      RETURN
        e.mongoId AS mongoId,
        a.symbol AS asset,
        e.title AS title,
        e.description AS description,
        e.source AS source,
        e.url AS url,
        e.eventDate AS eventDate
      ORDER BY e.eventDate DESC
      LIMIT $limit
      `,
      {
        asset: asset.trim().toUpperCase(),
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        limit: neo4j.int(safeLimit),
      }
    );

    return result.records.map((record) => ({
      mongoId: record.get("mongoId"),
      asset: record.get("asset"),
      title: record.get("title"),
      description: record.get("description"),
      source: record.get("source"),
      url: record.get("url"),
      eventDate: record.get("eventDate"),
    }));
  } finally {
    await session.close();
  }
};

// Close the Neo4j driver when the application shuts down.
const closeNeo4jGraphDriver = async () => {
  if (driver) {
    const activeDriver = driver;
    driver = undefined;
    await activeDriver.close();
  }
};

module.exports = {
  syncMarketEventToGraph,
  getMarketEventsFromGraph,
  closeNeo4jGraphDriver,
};
