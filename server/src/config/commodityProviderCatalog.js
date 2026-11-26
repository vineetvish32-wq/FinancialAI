const commodityProviderCatalog = {
    GOLD: {
        function: "GOLD_SILVER_HISTORY",
        intervals: ["daily", "weekly", "monthly"],
    },

    SILVER: {
        function: "GOLD_SILVER_HISTORY",
        intervals: ["daily", "weekly", "monthly"],
    },

    WTI: {
        function: "WTI",
        intervals: ["daily", "weekly", "monthly"],
    },

    BRENT: {
        function: "BRENT",
        intervals: ["daily", "weekly", "monthly"],
    },

    NATURAL_GAS: {
        function: "NATURAL_GAS",
        intervals: ["daily", "weekly", "monthly"],
    },

    COPPER: {
        function: "COPPER",
        intervals: ["monthly", "quarterly", "annual"],
    },
};

module.exports = commodityProviderCatalog;