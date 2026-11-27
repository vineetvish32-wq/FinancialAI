const axios = require("axios");

const BINANCE_BASE_URL = "https://data-api.binance.vision/api/v3";

async function get24HourTicker(symbol) {
    const response = await axios.get(
        `${BINANCE_BASE_URL}/ticker/24hr`,
        {
            params: {
                symbol: symbol.toUpperCase()
            }
        }
    );
    
    return response.data;
}

async function getKlines(symbol, interval = "1h", limit = 100) {
    const response = await axios.get(
        `${BINANCE_BASE_URL}/klines`,
        {
            params: {
                symbol: symbol.toUpperCase(),
                interval,
                limit
            }
        }
    );

    return response.data;
}

module.exports = {
    get24HourTicker,
    getKlines
};  