import { useEffect, useState } from "react";
import "./App.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Auth from "./components/Auth";
import {
    getUser,
    getToken,
    clearAuth,
} from "./utils/auth";

const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const navigation = [
    { label: "Dashboard", icon: "▦" },
    { label: "Market Overview", icon: "◈" },
    { label: "Risk Analysis", icon: "⌁" },
    { label: "AI Investigation", icon: "✧" },
];

const assets = [
    {
        symbol: "BTCUSDT",
        name: "Bitcoin",
        type: "CRYPTO",
        endpoint: "/market-data/BTCUSDT",
        getPrice: (result) => result?.data?.price,
        getTimestamp: (result) => result?.data?.timestamp,
        unit: "USD",
    },
    {
        symbol: "GOLD",
        name: "Gold",
        type: "COMMODITY",
        endpoint: "/commodities/spot/GOLD",
        getPrice: (result) => result?.data?.price,
        getTimestamp: (result) => result?.data?.timestamp,
        unit: "USD",
    },
    {
        symbol: "SILVER",
        name: "Silver",
        type: "COMMODITY",
        endpoint: "/commodities/spot/SILVER",
        getPrice: (result) => result?.data?.price,
        getTimestamp: (result) => result?.data?.timestamp,
        unit: "USD",
    },
    {
        symbol: "WTI",
        name: "Crude Oil WTI",
        type: "COMMODITY",
        endpoint: "/commodities/latest/WTI",
        getPrice: (result) => result?.data?.price,
        getTimestamp: (result) => result?.data?.timestamp,
        unit: "USD / barrel",
    },
];

// Format a market price as USD.
function formatPrice(price) {
    if (
        price === null ||
        price === undefined ||
        !Number.isFinite(Number(price))
    ) {
        return "--";
    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(price));
}

// Format a timestamp for display.
function formatTimestamp(timestamp) {
    if (!timestamp) return "Timestamp unavailable";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return "Timestamp unavailable";
    }

    return `Updated ${date.toLocaleString()}`;
}

// Reusable historical price chart component.
function HistoricalPriceChart({
    data,
    loading,
    error,
    symbol,
    interval,
}) {
    if (loading) {
        return (
            <p className="data-message">
                Loading historical price data...
            </p>
        );
    }

    if (error) {
        return (
            <p className="data-message" style={{ color: "#ef7777" }}>
                {error}
            </p>
        );
    }

    if (!data || data.length < 2) {
        return (
            <p className="data-message">
                Not enough historical data to display a chart.
            </p>
        );
    }

    const width = 900;
    const height = 320;

    const padding = {
        top: 25,
        right: 25,
        bottom: 45,
        left: 85,
    };

    // Calculate the actual drawing area of the chart.
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const values = data.map((item) => Number(item.close));

    const minPrice = Math.min(...values);
    const maxPrice = Math.max(...values);

    const priceRange = maxPrice - minPrice || 1;
    const chartRange = priceRange * 0.1;

    const chartMin = minPrice - chartRange;
    const chartMax = maxPrice + chartRange;

    // Convert each historical record into an SVG coordinate.
    const points = data.map((item, index) => {
        const x =
            padding.left +
            (index / (data.length - 1)) * chartWidth;

        const y =
            padding.top +
            ((chartMax - Number(item.close)) /
                (chartMax - chartMin)) *
            chartHeight;

        return {
            x,
            y,
            price: Number(item.close),
            timestamp: item.timestamp,
        };
    });

    // Create the SVG line path.
    const path = points
        .map((point, index) => {
            return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
        })
        .join(" ");

    const formatAxisPrice = (price) =>
        price.toLocaleString("en-US", {
            maximumFractionDigits: 2,
        });

    return (
        <div style={{ width: "100%", overflowX: "auto" }}>
            <svg
                viewBox={`0 0 ${width} ${height}`}
                style={{
                    width: "100%",
                    minWidth: "500px",
                    display: "block",
                }}
                role="img"
                aria-label={`${symbol} historical closing prices`}
            >
                {/* Horizontal grid lines and price labels */}
                {[0, 1, 2, 3, 4].map((index) => {
                    const y =
                        padding.top +
                        (index / 4) * chartHeight;

                    const price =
                        chartMax -
                        (index / 4) * (chartMax - chartMin);

                    return (
                        <g key={index}>
                            <line
                                x1={padding.left}
                                y1={y}
                                x2={width - padding.right}
                                y2={y}
                                stroke="currentColor"
                                opacity="0.12"
                            />

                            <text
                                x={padding.left - 10}
                                y={y + 4}
                                textAnchor="end"
                                fontSize="12"
                                fill="currentColor"
                            >
                                {formatAxisPrice(price)}
                            </text>
                        </g>
                    );
                })}

                {/* Historical closing-price line */}
                <path
                    d={path}
                    fill="none"
                    stroke="#65a8ff"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />

                {/* Individual historical price points */}
                {points.map((point, index) => (
                    <circle
                        key={index}
                        cx={point.x}
                        cy={point.y}
                        r="3"
                        fill="#65a8ff"
                    >
                        <title>
                            {new Date(point.timestamp).toLocaleString()}
                            {" — "}
                            {formatAxisPrice(point.price)}
                        </title>
                    </circle>
                ))}

                {/* Starting date */}
                <text
                    x={padding.left}
                    y={height - 12}
                    fontSize="12"
                    fill="currentColor"
                >
                    {new Date(
                        data[0].timestamp
                    ).toLocaleDateString()}
                </text>

                {/* Ending date */}
                <text
                    x={width - padding.right}
                    y={height - 12}
                    textAnchor="end"
                    fontSize="12"
                    fill="currentColor"
                >
                    {new Date(
                        data[data.length - 1].timestamp
                    ).toLocaleDateString()}
                </text>
            </svg>

            <p
                className="data-message"
                style={{ textAlign: "center", marginTop: "5px" }}
            >
                Closing price (USD) · {interval === "1h" ? "Hourly" : "Daily"} data
            </p>
        </div>
    );
}

function App() {

    const [authUser, setAuthUser] = useState(() => getUser());

    const handleLogin = (user) => {
        setAuthUser(user);
    };

    const handleLogout = () => {
        clearAuth();
        setAuthUser(null);
    };
    const [activePage, setActivePage] = useState("Dashboard");

    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    const [backendStatus, setBackendStatus] = useState("checking");

    // Latest market prices used by the Dashboard.
    const [marketData, setMarketData] = useState(() =>
        Object.fromEntries(
            assets.map((asset) => [
                asset.symbol,
                {
                    price: null,
                    timestamp: null,
                    unit: asset.unit,
                    loading: true,
                    error: null,
                },
            ])
        )
    );

    // Historical market data used by Market Overview.
    const [selectedHistorySymbol, setSelectedHistorySymbol] =
        useState("BTCUSDT");

    const [historicalData, setHistoricalData] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState(null);

    // Risk Analysis state.
    const [selectedRiskSymbol, setSelectedRiskSymbol] =
        useState("BTCUSDT");

    const [riskAnalysis, setRiskAnalysis] = useState(null);
    const [riskLoading, setRiskLoading] = useState(false);
    const [riskError, setRiskError] = useState(null);

    // AI Investigation state.
    const [investigationQuestion, setInvestigationQuestion] =
        useState("");

    const [investigationResult, setInvestigationResult] =
        useState(null);

    const [investigationLoading, setInvestigationLoading] =
        useState(false);

    const [investigationError, setInvestigationError] =
        useState(null);

    // Check backend and fetch the latest price of all four assets.
    useEffect(() => {
        let isActive = true;

        async function checkBackend() {
            try {
                const response = await fetch(`${API_BASE_URL}/status`);
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error("Backend health check failed");
                }

                if (isActive) {
                    setBackendStatus("connected");
                }
            } catch (error) {
                if (isActive) {
                    setBackendStatus("disconnected");
                }
            }
        }

        async function fetchAsset(asset) {
            try {
                const response = await fetch(
                    `${API_BASE_URL}${asset.endpoint}`,
                    {
                        headers: {
                            Authorization: `Bearer ${getToken()}`,
                        },
                    }
                );

                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(
                        result.message || "Unable to fetch market data"
                    );
                }

                const price = asset.getPrice(result);
                const timestamp = asset.getTimestamp(result);

                if (
                    price === null ||
                    price === undefined ||
                    !Number.isFinite(Number(price))
                ) {
                    throw new Error("Price data is unavailable");
                }

                return {
                    symbol: asset.symbol,
                    price: Number(price),
                    timestamp,
                    unit: asset.unit,
                    loading: false,
                    error: null,
                };
            } catch (error) {
                return {
                    symbol: asset.symbol,
                    price: null,
                    timestamp: null,
                    unit: asset.unit,
                    loading: false,
                    error: error.message || "Failed to load market data",
                };
            }
        }

        async function loadDashboard() {
            checkBackend();

            // Wait until the user is logged in.
            if (!authUser || !getToken()) return;

            const results = await Promise.all(
                assets.map((asset) => fetchAsset(asset))
            );

            if (!isActive) return;

            const updatedData = Object.fromEntries(
                results.map((item) => [item.symbol, item])
            );

            setMarketData(updatedData);
        }
        loadDashboard();

        return () => {
            isActive = false;
        };
    }, [authUser]);

    // Fetch historical records when Market Overview is opened
    // or when the user selects a different asset.
    useEffect(() => {
        if (activePage !== "Market Overview") return;

        let isActive = true;

        async function fetchHistoricalData() {
            setHistoryLoading(true);
            setHistoryError(null);
            setHistoricalData([]);

            try {
                const selectedAsset = assets.find(
                    (asset) => asset.symbol === selectedHistorySymbol
                );

                if (!selectedAsset) {
                    throw new Error("Selected asset not found");
                }

                const interval =
                    selectedAsset.type === "CRYPTO" ? "1h" : "daily";

                const response = await fetch(
                    `${API_BASE_URL}/historical-market-data/${selectedHistorySymbol}?interval=${interval}&limit=50`,
                    {
                        headers: {
                            Authorization: `Bearer ${getToken()}`,
                        },
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Unable to fetch historical data"
                    );
                }

                // Keep only records with a valid close price and timestamp.
                const validData = (result.data || [])
                    .filter(
                        (item) =>
                            Number.isFinite(Number(item.close)) &&
                            item.timestamp &&
                            !Number.isNaN(
                                new Date(item.timestamp).getTime()
                            )
                    )
                    .sort(
                        (a, b) =>
                            new Date(a.timestamp) -
                            new Date(b.timestamp)
                    );

                if (isActive) {
                    setHistoricalData(validData);
                }
            } catch (error) {
                if (isActive) {
                    setHistoryError(
                        error.message ||
                        "Failed to load historical data"
                    );
                }
            } finally {
                if (isActive) {
                    setHistoryLoading(false);
                }
            }
        }

        fetchHistoricalData();

        return () => {
            isActive = false;
        };
    }, [activePage, selectedHistorySymbol]);


    // Fetch risk analysis when the Risk Analysis page is opened
    // or when the selected asset changes.
    useEffect(() => {
        if (activePage !== "Risk Analysis") return;

        let isActive = true;

        async function fetchRiskAnalysis() {
            setRiskLoading(true);
            setRiskError(null);
            setRiskAnalysis(null);

            try {
                const selectedAsset = assets.find(
                    (asset) => asset.symbol === selectedRiskSymbol
                );

                if (!selectedAsset) {
                    throw new Error("Selected asset not found");
                }

                const interval =
                    selectedAsset.type === "CRYPTO" ? "1h" : "daily";

                const analyses = [
                    {
                        key: "priceAnomaly",
                        endpoint: "price-anomaly",
                    },
                    {
                        key: "volumeAnomaly",
                        endpoint: "volume-anomaly",
                    },
                    {
                        key: "priceVolumeDivergence",
                        endpoint: "price-volume-divergence",
                    },
                    {
                        key: "volatilityAnomaly",
                        endpoint: "volatility-anomaly",
                    },
                ];

                const results = await Promise.all(
                    analyses.map(async (analysis) => {
                        try {
                            const response = await fetch(
                                `${API_BASE_URL}/signals/${analysis.endpoint}/${selectedRiskSymbol}?interval=${interval}&limit=31`,
                                {
                                    headers: {
                                        Authorization: `Bearer ${getToken()}`,
                                    },
                                }
                            );

                            const result = await response.json();

                            if (!response.ok || !result.success) {
                                throw new Error(
                                    result.message || "Analysis request failed"
                                );
                            }

                            return [analysis.key, result];
                        } catch (error) {
                            return [
                                analysis.key,
                                {
                                    success: false,
                                    message: error.message,
                                    data: null,
                                },
                            ];
                        }
                    })
                );

                if (isActive) {
                    setRiskAnalysis(Object.fromEntries(results));
                }
            } catch (error) {
                if (isActive) {
                    setRiskError(
                        error.message || "Failed to load risk analysis"
                    );
                }
            } finally {
                if (isActive) {
                    setRiskLoading(false);
                }
            }
        }

        fetchRiskAnalysis();

        return () => {
            isActive = false;
        };
    }, [activePage, selectedRiskSymbol, authUser]);

    // Submit an investigation question to the backend.
    const handleInvestigationSubmit = async (event) => {
        event.preventDefault();

        if (!investigationQuestion.trim()) {
            setInvestigationError(
                "Please enter an investigation question."
            );
            return;
        }

        setInvestigationLoading(true);
        setInvestigationError(null);
        setInvestigationResult(null);

        try {
            const response = await fetch(
                `${API_BASE_URL}/investigations/query`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${getToken()}`,
                    },
                    body: JSON.stringify({
                        question: investigationQuestion.trim(),
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Investigation request failed."
                );
            }

            setInvestigationResult(result.data);

        } catch (error) {
            setInvestigationError(
                error.message || "Failed to complete investigation."
            );

        } finally {
            setInvestigationLoading(false);
        }
    };

    // Dashboard market-data status.
    const allAssetsLoaded = assets.every(
        (asset) => !marketData[asset.symbol].loading
    );

    const allAssetsSuccessful = assets.every(
        (asset) => !marketData[asset.symbol].error
    );

    let marketStatus = "LOADING MARKET DATA";

    if (allAssetsLoaded && allAssetsSuccessful) {
        marketStatus = "MARKET DATA CONNECTED";
    } else if (allAssetsLoaded) {
        marketStatus = "SOME DATA UNAVAILABLE";
    }

    const selectedInterval =
        selectedHistorySymbol === "BTCUSDT" ? "1h" : "daily";

    // Dashboard page.
    function renderDashboard() {
        return (
            <>
                <section className="welcome-section">
                    <div>
                        <p className="eyebrow">
                            MARKET INTELLIGENCE PLATFORM
                        </p>

                        <h2>
                            Understand the market.
                            <br />
                            Investigate the signals.
                        </h2>

                        <p className="welcome-description">
                            Analyze crypto and commodity market movements
                            using historical data, risk signals and
                            AI-powered investigations.
                        </p>
                    </div>

                    <div className="welcome-decoration">F</div>
                </section>

                <section className="section-block">
                    <div className="section-heading">
                        <div>
                            <h2>Market Overview</h2>
                            <p>Your tracked market assets</p>
                        </div>

                        <span className="pending-label">
                            {marketStatus}
                        </span>
                    </div>

                    <div className="asset-grid">
                        {assets.map((asset) => {
                            const data = marketData[asset.symbol];

                            return (
                                <div
                                    className="asset-card"
                                    key={asset.symbol}
                                >
                                    <div className="asset-card-top">
                                        <div>
                                            <h3>{asset.name}</h3>
                                            <span>{asset.symbol}</span>
                                        </div>

                                        <span className="asset-type">
                                            {asset.type}
                                        </span>
                                    </div>

                                    <div className="asset-price-placeholder">
                                        {data.loading
                                            ? "Loading..."
                                            : data.error
                                                ? "--"
                                                : formatPrice(data.price)}
                                    </div>

                                    <p className="data-message">
                                        {data.loading &&
                                            "Fetching market data..."}

                                        {!data.loading &&
                                            data.error &&
                                            data.error}

                                        {!data.loading &&
                                            !data.error &&
                                            `${data.unit} · ${formatTimestamp(
                                                data.timestamp
                                            )}`}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section className="section-block">
                    <div className="section-heading">
                        <div>
                            <h2>Intelligence Workspace</h2>
                            <p>
                                Explore market risks and investigate
                                movements
                            </p>
                        </div>
                    </div>

                    <div className="workspace-grid">
                        <button
                            className="workspace-card"
                            onClick={() => setActivePage("Risk Analysis")}
                        >
                            <span className="workspace-icon risk-icon">
                                ⌁
                            </span>

                            <h3>Risk Analysis</h3>

                            <p>
                                Examine price anomalies, volatility and
                                unusual market activity.
                            </p>

                            <span className="card-link">
                                Explore analysis →
                            </span>
                        </button>

                        <button
                            className="workspace-card"
                            onClick={() =>
                                setActivePage("AI Investigation")
                            }
                        >
                            <span className="workspace-icon ai-icon">
                                ✧
                            </span>

                            <h3>AI Investigation</h3>

                            <p>
                                Investigate market movements with
                                supporting evidence and related news.
                            </p>

                            <span className="card-link">
                                Start investigation →
                            </span>
                        </button>
                    </div>
                </section>
            </>
        );
    }

    // Market Overview page.
    function renderMarketOverview() {
        return (
            <>
                <section className="section-block">
                    <div className="section-heading">
                        <div>
                            <h2>Historical Price Analysis</h2>
                            <p>
                                Explore historical closing prices for
                                your tracked assets
                            </p>
                        </div>
                    </div>

                    {/* Asset selection buttons */}
                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "10px",
                            marginBottom: "20px",
                        }}
                    >
                        {assets.map((asset) => (
                            <button
                                key={asset.symbol}
                                type="button"
                                className="nav-item"
                                onClick={() =>
                                    setSelectedHistorySymbol(asset.symbol)
                                }
                                style={{
                                    width: "auto",
                                    marginBottom: 0,
                                    padding: "10px 16px",
                                    opacity:
                                        selectedHistorySymbol === asset.symbol
                                            ? 1
                                            : 0.65,
                                    border:
                                        selectedHistorySymbol === asset.symbol
                                            ? "1px solid #65a8ff"
                                            : "1px solid #27344b",
                                    background:
                                        selectedHistorySymbol === asset.symbol
                                            ? "#282b58"
                                            : "#121c30",
                                }}
                            >
                                {asset.name}
                            </button>
                        ))}
                    </div>

                    {/* Historical chart container */}
                    <div
                        className="asset-card"
                        style={{ padding: "22px" }}
                    >
                        <div style={{ marginBottom: "20px" }}>
                            <h3
                                style={{
                                    color: "#f1f5f9",
                                    fontSize: "17px",
                                    marginBottom: "6px",
                                }}
                            >
                                {selectedHistorySymbol}
                            </h3>

                            <p className="data-message">
                                Interval:{" "}
                                {selectedInterval === "1h"
                                    ? "1 hour"
                                    : "Daily"}
                                {" · "}
                                Historical closing prices
                            </p>
                        </div>

                        <HistoricalPriceChart
                            data={historicalData}
                            loading={historyLoading}
                            error={historyError}
                            symbol={selectedHistorySymbol}
                            interval={selectedInterval}
                        />

                        {!historyLoading &&
                            !historyError &&
                            historicalData.length > 0 && (
                                <p className="data-message">
                                    Showing {historicalData.length} historical
                                    records.
                                    <br />
                                    Latest record:{" "}
                                    {formatTimestamp(
                                        historicalData[
                                            historicalData.length - 1
                                        ].timestamp
                                    )}
                                </p>
                            )}
                    </div>
                </section>

                {/* Historical records table */}
                <section className="section-block">
                    <div className="section-heading">
                        <div>
                            <h2>Historical Market Records</h2>
                            <p>
                                Closing prices returned by the backend
                            </p>
                        </div>
                    </div>

                    <div
                        style={{
                            overflowX: "auto",
                            background: "#121c30",
                            border: "1px solid #27344b",
                            borderRadius: "10px",
                        }}
                    >
                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                textAlign: "left",
                                fontSize: "12px",
                            }}
                        >
                            <thead>
                                <tr style={{ color: "#aab6ca" }}>
                                    <th style={tableCellStyle}>Date and time</th>
                                    <th style={tableCellStyle}>Symbol</th>
                                    <th style={tableCellStyle}>Interval</th>
                                    <th style={tableCellStyle}>Closing price</th>
                                </tr>
                            </thead>

                            <tbody>
                                {historicalData
                                    .slice()
                                    .reverse()
                                    .map((item, index) => (
                                        <tr
                                            key={`${item.timestamp}-${index}`}
                                            style={{
                                                color: "#e5e7eb",
                                                borderTop:
                                                    "1px solid #27344b",
                                            }}
                                        >
                                            <td style={tableCellStyle}>
                                                {new Date(
                                                    item.timestamp
                                                ).toLocaleString()}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {selectedHistorySymbol}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {selectedInterval}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {formatPrice(item.close)}
                                            </td>
                                        </tr>
                                    ))}

                                {!historyLoading &&
                                    !historyError &&
                                    historicalData.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan="4"
                                                style={tableCellStyle}
                                            >
                                                No historical records available.
                                            </td>
                                        </tr>
                                    )}

                                {historyLoading && (
                                    <tr>
                                        <td
                                            colSpan="4"
                                            style={tableCellStyle}
                                        >
                                            Loading historical records...
                                        </td>
                                    </tr>
                                )}

                                {historyError && (
                                    <tr>
                                        <td
                                            colSpan="4"
                                            style={tableCellStyle}
                                        >
                                            {historyError}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </>
        );
    }



    function renderRiskAnalysis() {
        // Show loading message while API requests are running.
        if (riskLoading) {
            return (
                <section className="section-block asset-card">
                    <p className="data-message">
                        Loading risk analysis...
                    </p>
                </section>
            );
        }

        // Show general error if risk analysis cannot be loaded.
        if (riskError) {
            return (
                <section className="section-block asset-card">
                    <p
                        className="data-message"
                        style={{ color: "#ef7777" }}
                    >
                        {riskError}
                    </p>
                </section>
            );
        }

        // Helper function to display analysis status.
        function getAnalysisStatus(result, type) {
            if (!result || !result.success) {
                return result?.message || "Analysis request failed";
            }

            const data = result.data;

            if (!data && type === "priceAnomaly") {
                return "No price anomaly detected";
            }

            if (!data) {
                return "No analysis data available";
            }

            if (
                (type === "volumeAnomaly" ||
                    type === "priceVolumeDivergence") &&
                data.volumeAvailable === false
            ) {
                return "Volume data unavailable";
            }

            if (data.analysisAvailable === false) {
                return data.message || "Analysis unavailable";
            }

            if (type === "priceAnomaly") {
                return "Price anomaly detected";
            }

            if (type === "volumeAnomaly") {
                return data.isAnomaly
                    ? "Volume anomaly detected"
                    : "No volume anomaly detected";
            }

            if (type === "priceVolumeDivergence") {
                return data.isDivergence
                    ? `Divergence detected: ${data.divergenceType}`
                    : "No price-volume divergence detected";
            }

            if (type === "volatilityAnomaly") {
                return data.isAnomaly
                    ? "Volatility anomaly detected"
                    : "No volatility anomaly detected";
            }

            return "Analysis completed";
        }

        // Four analysis results.
        const analysisCards = [
            {
                key: "priceAnomaly",
                title: "Price Anomaly",
                description:
                    "Identifies unusual price movements using statistical analysis.",
            },
            {
                key: "volumeAnomaly",
                title: "Volume Anomaly",
                description:
                    "Checks whether trading volume is unusually high or low.",
            },
            {
                key: "priceVolumeDivergence",
                title: "Price-Volume Divergence",
                description:
                    "Checks whether price movement and volume movement disagree.",
            },
            {
                key: "volatilityAnomaly",
                title: "Volatility Anomaly",
                description:
                    "Identifies unusual changes in historical price volatility.",
            },
        ];

        return (
            <div>
                {/* Page heading */}
                <div style={{ marginBottom: "24px" }}>
                    <h2>Risk Analysis</h2>
                    <p>
                        Analyze market anomalies, volume behavior,
                        price-volume divergence and volatility.
                    </p>
                </div>

                {/* Asset selector */}
                <div style={{ marginBottom: "24px" }}>
                    <h3>Select Asset</h3>

                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "12px",
                        }}
                    >
                        {assets.map((asset) => (
                            <button
                                key={asset.symbol}
                                onClick={() =>
                                    setSelectedRiskSymbol(asset.symbol)
                                }
                                style={{
                                    padding: "10px 18px",
                                    borderRadius: "8px",
                                    border:
                                        selectedRiskSymbol === asset.symbol
                                            ? "2px solid #3b82f6"
                                            : "1px solid #444",
                                    background:
                                        selectedRiskSymbol === asset.symbol
                                            ? "#1e3a5f"
                                            : "transparent",
                                    color: "inherit",
                                    cursor: "pointer",
                                }}
                            >
                                {asset.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Risk analysis result cards */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(auto-fit, minmax(240px, 1fr))",
                        gap: "16px",
                    }}
                >
                    {analysisCards.map((card) => {
                        const result = riskAnalysis?.[card.key];

                        const status = getAnalysisStatus(
                            result,
                            card.key
                        );

                        const data = result?.data;

                        return (
                            <section
                                key={card.key}
                                className="section-block asset-card"
                                style={{ padding: "22px" }}
                            >
                                <h3 style={{ marginBottom: "10px" }}>
                                    {card.title}
                                </h3>

                                <p
                                    className="data-message"
                                    style={{ marginBottom: "16px" }}
                                >
                                    {card.description}
                                </p>

                                <p
                                    style={{
                                        fontSize: "14px",
                                        fontWeight: "600",
                                        marginBottom: "12px",
                                    }}
                                >
                                    {status}
                                </p>

                                {data && (
                                    <div
                                        style={{
                                            fontSize: "13px",
                                            color: "#aab4c3",
                                        }}
                                    >
                                        {data.severity && (
                                            <p>
                                                Severity: {data.severity}
                                            </p>
                                        )}

                                        {data.zScore !== undefined && (
                                            <p>
                                                Z-Score:{" "}
                                                {Number(data.zScore).toFixed(2)}
                                            </p>
                                        )}

                                        {data.volatilityZScore !== undefined &&
                                            data.volatilityZScore !== null && (
                                                <p>
                                                    Volatility Z-Score:{" "}
                                                    {Number(
                                                        data.volatilityZScore
                                                    ).toFixed(2)}
                                                </p>
                                            )}

                                        {data.latestVolume !== undefined && (
                                            <p>
                                                Latest Volume:{" "}
                                                {Number(
                                                    data.latestVolume
                                                ).toFixed(2)}
                                            </p>
                                        )}

                                        {data.priceChange !== undefined && (
                                            <p>
                                                Price Change:{" "}
                                                {Number(
                                                    data.priceChange
                                                ).toFixed(2)}%
                                            </p>
                                        )}

                                        {data.volumeChange !== undefined && (
                                            <p>
                                                Volume Change:{" "}
                                                {Number(
                                                    data.volumeChange
                                                ).toFixed(2)}%
                                            </p>
                                        )}

                                        {data.latestReturn !== undefined && (
                                            <p>
                                                Latest Return:{" "}
                                                {Number(
                                                    data.latestReturn
                                                ).toFixed(3)}%
                                            </p>
                                        )}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            </div>
        );
    }


    function renderAIInvestigation() {
        return (
            <section
                className="section-block asset-card"
                style={{ padding: "28px" }}
            >
                <h2
                    style={{
                        color: "#f1f5f9",
                        fontSize: "19px",
                        marginBottom: "12px",
                    }}
                >
                    AI Market Investigation
                </h2>

                <p className="data-message">
                    Investigate market movements using historical
                    market data, related news and AI-generated explanations.
                </p>

                <form onSubmit={handleInvestigationSubmit}>
                    <label
                        htmlFor="investigation-question"
                        style={{
                            display: "block",
                            color: "#f1f5f9",
                            marginTop: "24px",
                            marginBottom: "10px",
                        }}
                    >
                        Enter your investigation question
                    </label>

                    <textarea
                        id="investigation-question"
                        value={investigationQuestion}
                        onChange={(event) =>
                            setInvestigationQuestion(event.target.value)
                        }
                        placeholder="Example: Why did Bitcoin price move significantly?"
                        rows={4}
                        required
                        style={{
                            width: "100%",
                            padding: "14px",
                            borderRadius: "8px",
                            background: "#0f172a",
                            color: "#f1f5f9",
                            border: "1px solid #334155",
                            resize: "vertical",
                            fontSize: "14px",
                        }}
                    />

                    <button
                        type="submit"
                        disabled={investigationLoading}
                        style={{
                            marginTop: "16px",
                            padding: "12px 20px",
                            borderRadius: "8px",
                            border: "none",
                            cursor: investigationLoading
                                ? "not-allowed"
                                : "pointer",
                        }}
                    >
                        {investigationLoading
                            ? "Investigating..."
                            : "Investigate Market"}
                    </button>
                </form>

                {investigationError && (
                    <p className="error-message">
                        {investigationError}
                    </p>
                )}

                {investigationResult && (
                    <div className="section-block asset-card">
                        <h3>AI Investigation Report</h3>

                        <div className="investigation-explanation">
                            <h4>AI-Generated Explanation</h4>

                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {investigationResult.explanation}
                            </ReactMarkdown>
                        </div>
                    </div>
                )}
            </section>
        );
    }

    if (!authUser || !getToken()) {
        return <Auth onLogin={handleLogin} />;
    }

    return (
        <div className="app-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="brand">
                    <div className="brand-icon">F</div>

                    <div>
                        <h2>FinancialAI</h2>
                        <span>Market Intelligence</span>
                    </div>
                </div>

                <div className="nav-section">
                    <p className="nav-heading">WORKSPACE</p>

                    {navigation.map((item) => (
                        <button
                            key={item.label}
                            className={`nav-item ${activePage === item.label ? "active" : ""
                                }`}
                            onClick={() => setActivePage(item.label)}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="sidebar-bottom">
                    <div className="system-status">
                        <span
                            className={`status-dot status-${backendStatus}`}
                        ></span>

                        <div>
                            <strong>System status</strong>

                            <span>
                                {backendStatus === "checking" &&
                                    "Checking backend..."}

                                {backendStatus === "connected" &&
                                    "Backend connected"}

                                {backendStatus === "disconnected" &&
                                    "Backend unavailable"}
                            </span>
                        </div>
                    </div>

                    <p className="sidebar-version">
                        FinancialAI · MVP
                    </p>
                </div>
            </aside>

            {/* Main content */}
            <main className="main-area">
                <header className="topbar">
                    <div>
                        <p className="breadcrumb">
                            FinancialAI / Workspace
                        </p>

                        <h1>{activePage}</h1>
                    </div>

                    <div className="topbar-right">
                        <div className="profile-menu-container">
                            <button
                                type="button"
                                className={`profile-trigger ${profileMenuOpen ? "profile-trigger-active" : ""
                                    }`}
                                onClick={() =>
                                    setProfileMenuOpen((previous) => !previous)
                                }
                                aria-label="Open profile menu"
                                aria-haspopup="true"
                                aria-expanded={profileMenuOpen}
                            >
                                <div className="profile-avatar">
                                    {authUser.name?.trim()?.charAt(0).toUpperCase() || "U"}
                                </div>

                                <div className="profile-info">
                                    <span className="profile-name">
                                        {authUser.name || "User"}
                                    </span>

                                    <span className="profile-role">
                                        {authUser.role || "User"}
                                    </span>
                                </div>

                                <span className={`profile-chevron ${profileMenuOpen ? "profile-chevron-open" : ""
                                    }`}>
                                    ▾
                                </span>
                            </button>

                            {profileMenuOpen && (
                                <div className="profile-dropdown">
                                    <div className="profile-dropdown-header">
                                        <div className="profile-avatar profile-avatar-large">
                                            {authUser.name?.trim()?.charAt(0).toUpperCase() || "U"}
                                        </div>

                                        <div className="profile-dropdown-details">
                                            <strong>{authUser.name || "User"}</strong>

                                            <span>
                                                {authUser.email || "Account"}
                                            </span>

                                            <span className="profile-role-badge">
                                                {authUser.role || "User"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="profile-dropdown-divider"></div>

                                    <button
                                        type="button"
                                        className="profile-logout-button"
                                        onClick={handleLogout}
                                    >
                                        <span>↪</span>
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <div className="dashboard-content">
                    {activePage === "Dashboard" && renderDashboard()}

                    {activePage === "Market Overview" &&
                        renderMarketOverview()}

                    {activePage === "Risk Analysis" &&
                        renderRiskAnalysis()}

                    {activePage === "AI Investigation" &&
                        renderAIInvestigation()}

                    <footer className="dashboard-footer">
                        <span>
                            FinancialAI · Market Intelligence & Risk
                            Investigation
                        </span>

                        <span>Market intelligence · Informational use only</span>
                    </footer>
                </div>
            </main>
        </div>
    );
}

// Shared table cell styling.
const tableCellStyle = {
    padding: "13px 16px",
    whiteSpace: "nowrap",
};

export default App;
