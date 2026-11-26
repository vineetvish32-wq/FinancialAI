const understandQuestion = (question) => {
    const normalizedQuestion =
        question.trim().toLowerCase();

    let assetType = null;
    let asset = null;
    let intent = null;

    if (
        normalizedQuestion.includes("btc") ||
        normalizedQuestion.includes("bitcoin")
    ) {
        assetType = "Crypto";
        asset = "BTCUSDT";
    }

    if (
        normalizedQuestion.includes("gold")
    ) {
        assetType = "Commodity";
        asset = "GOLD";
    }

    if (
        normalizedQuestion.includes("silver")
    ) {
        assetType = "Commodity";
        asset = "SILVER";
    }

    if (
        normalizedQuestion.includes("wti") ||
        normalizedQuestion.includes("crude oil")
    ) {
        assetType = "Commodity";
        asset = "WTI";
    }

    if (
        normalizedQuestion.includes("price") ||
        normalizedQuestion.includes("move") ||
        normalizedQuestion.includes("movement")
    ) {
        intent = "price_movement";
    }

    return {
        question,
        asset,
        assetType,
        intent
    };
};

module.exports = {
    understandQuestion
};