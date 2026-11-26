const MarketEvent = require("../models/MarketEvent");
const { generateEmbeddings } = require("./embeddingService");
const { syncMarketEventToGraph } = require("./neo4jGraphService");

// Sync to Neo4j without interrupting MongoDB news storage.
const syncEventSafely = async (event) => {
  try {
    const result = await syncMarketEventToGraph(event);
    console.log("Neo4j market event sync successful:", result);
  } catch (error) {
    console.error(
      "Neo4j market event sync failed:",
      error.message
    );
  }
};

const saveMarketEvent = async (eventData) => {
  const existingEvent = await MarketEvent.findOne({
    url: eventData.url,
  });

  // Reuse the existing event if its embedding is valid.
  if (
    existingEvent &&
    Array.isArray(existingEvent.embedding) &&
    existingEvent.embedding.length === 384 &&
    existingEvent.embedding.every(Number.isFinite)
  ) {
    await syncEventSafely(existingEvent);
    return existingEvent;
  }

  // Build the text used to generate the embedding.
  const textForEmbedding = [
    `Asset: ${eventData.asset}`,
    `Title: ${eventData.title}`,
    `Description: ${eventData.description || ""}`,
    `Source: ${eventData.source}`,
  ].join(". ");

  const embeddings = await generateEmbeddings([textForEmbedding]);
  const embedding = embeddings[0];

  // Validate the embedding before saving it.
  if (
    !Array.isArray(embedding) ||
    embedding.length !== 384 ||
    !embedding.every(Number.isFinite)
  ) {
    throw new Error("Invalid embedding: expected 384 valid numbers");
  }

  if (existingEvent) {
    // Update the existing event if its embedding was missing or invalid.
    existingEvent.embedding = embedding;
    await existingEvent.save();

    await syncEventSafely(existingEvent);
    return existingEvent;
  }

  // Save the new event to MongoDB first.
  const savedEvent = await MarketEvent.create({
    ...eventData,
    embedding,
  });

  // Then sync it to Neo4j.
  await syncEventSafely(savedEvent);

  return savedEvent;
};

const mapNewsToMarketEvent = (article, asset, assetType) => {
  return {
    asset: asset.trim().toUpperCase(),
    assetType,
    title: article.title,
    description: article.description || "",
    source: article.source,
    url: article.url,
    eventDate: article.published_at,
  };
};

const saveMarketNewsAsEvents = async (articles, asset, assetType) => {
  const savedEvents = [];

  for (const article of articles) {
    const eventData = mapNewsToMarketEvent(article, asset, assetType);
    const savedEvent = await saveMarketEvent(eventData);

    savedEvents.push(savedEvent);
  }

  return savedEvents;
};

const getMarketEvents = async (asset, startDate, endDate) => {
  const normalizedAsset = asset.trim().toUpperCase();

  return MarketEvent.find({
    asset: normalizedAsset,
    eventDate: {
      $gte: startDate,
      $lte: endDate,
    },
  }).sort({ eventDate: -1 });
};

module.exports = {
  saveMarketEvent,
  mapNewsToMarketEvent,
  saveMarketNewsAsEvents,
  getMarketEvents,
};
