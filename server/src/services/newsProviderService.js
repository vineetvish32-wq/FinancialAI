const MARKET_AUX_URL = "https://api.marketaux.com/v1/news/all";

const NEWS_ARTICLE_LIMIT = 50;
const MAX_NEWS_PAGES = 3;

const formatMarketauxDate = (date) => {
  return date.toISOString().slice(0, 19);
};

const getMarketNews = async (asset, startDate, endDate) => {
  const normalizedAsset = asset.trim().toUpperCase();

  if (!process.env.MARKETAUX_API_TOKEN) {
    throw new Error("MARKETAUX_API_TOKEN is not configured");
  }

  const articlesById = new Map();

  for (let page = 1; page <= MAX_NEWS_PAGES; page++) {
    const params = new URLSearchParams({
      api_token: process.env.MARKETAUX_API_TOKEN,
      search: normalizedAsset === "BTCUSDT" ? "Bitcoin" : normalizedAsset,
      published_after: formatMarketauxDate(startDate),
      published_before: formatMarketauxDate(endDate),
      language: "en",
      limit: String(NEWS_ARTICLE_LIMIT),
      page: String(page),
    });

    console.log("Marketaux request:", {
      asset: normalizedAsset,
      requestedLimit: params.get("limit"),
      page,
    });

    const response = await fetch(
      `${MARKET_AUX_URL}?${params.toString()}`
    );

    if (!response.ok) {
      const errorText = await response.text();

      // Keep articles collected if a later page fails.
      if (page > 1 && articlesById.size > 0) {
        console.warn(
          `Marketaux page ${page} failed (${response.status}). ` +
          "Returning articles collected so far."
        );
        break;
      }

      throw new Error(
        `Marketaux API request failed: ${response.status} - ${errorText}`
      );
    }

    const result = await response.json();
    const pageArticles = result.data || [];
    const effectiveLimit = Number(result.meta?.limit);

    console.log("Marketaux response metadata:", result.meta);

    for (const article of pageArticles) {
      const key = article.uuid || article.url;

      if (key && !articlesById.has(key)) {
        articlesById.set(key, article);
      }
    }

    console.log("Marketaux pagination progress:", {
      page,
      articlesOnPage: pageArticles.length,
      uniqueArticlesCollected: articlesById.size,
    });

    // Stop if no articles were returned or the page is incomplete.
    if (
      pageArticles.length === 0 ||
      (
        Number.isFinite(effectiveLimit) &&
        effectiveLimit > 0 &&
        pageArticles.length < effectiveLimit
      )
    ) {
      break;
    }
  }

  const articles = [...articlesById.values()].map((article) => ({
    title: article.title,
    description: article.description || "",
    source: article.source || article.source_name || "Unknown",
    url: article.url,
    published_at: article.published_at,
  }));

  console.log("Marketaux final result:", {
    asset: normalizedAsset,
    uniqueArticlesReturned: articles.length,
  });

  return articles;
};

module.exports = {
  getMarketNews,
};
