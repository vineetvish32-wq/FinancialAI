# FinancialAI – Market Intelligence & Risk Investigation

FinancialAI is a market intelligence platform that analyzes cryptocurrency and commodity market movements using historical market data, risk signals, related financial news, and AI-powered investigations.

The project aims to help users understand unusual market activity through data-driven analysis and evidence-supported AI explanations.

## Features

### 1. Market Overview
- View Bitcoin (BTCUSDT), Gold (GOLD), Silver (SILVER), and WTI Crude Oil market data.
- Retrieve cryptocurrency and commodity prices.
- Display the latest available market data and timestamps.

### 2. Historical Market Analysis
- Retrieve historical market price data.
- Analyze price movements over selected periods.
- Support cryptocurrency and commodity market data.

### 3. Risk Analysis
- Price anomaly detection.
- Volume anomaly detection where volume data is available.
- Price-volume divergence analysis.
- Volatility anomaly detection.
- Classify detected signals by severity and status.

### 4. AI Market Investigation
- Submit natural-language questions about market movements.
- Identify the relevant asset and investigation intent.
- Analyze historical market data and statistical evidence.
- Retrieve related financial news.
- Generate AI-powered explanations using Groq.
- Support evidence-based investigation rather than unsupported causal conclusions.

### 5. News and Knowledge Retrieval
- Retrieve relevant financial news using Marketaux.
- Store market events in MongoDB.
- Synchronize market events with Neo4j.
- Generate text embeddings using Cloudflare Workers AI.
- Retrieve relevant context using semantic similarity and time relevance.

### 6. Authentication
- User registration and login.
- Password hashing.
- JWT-based authentication.
- Protected API endpoints.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Graph Database | Neo4j |
| AI / LLM | Groq |
| Embeddings | Cloudflare Workers AI |
| Financial News | Marketaux |
| Market Data | Binance, Alpha Vantage |
| API Documentation | Swagger / OpenAPI |
| Authentication | JWT, bcrypt |

## System Architecture

```text
React Frontend
      |
      v
Express.js REST API
      |
      +------------------+
      |                  |
      v                  v
   MongoDB             Neo4j
      |                  |
      v                  v
Market Data         Market Events
      |                  |
      +--------+---------+
               |
               v
       AI Investigation
               |
       +-------+-------+
       |               |
       v               v
   Historical       RAG Context
   Market Data      Retrieval
                       |
                       v
                Groq LLM
                       |
                       v
              AI Explanation
                       |
                       v
                 React UI
```

## Project Structure

```text
FinancialIntelligence/
|
|-- client/
|   |-- src/
|   |-- public/
|   |-- package.json
|
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- providers/
|   |   |-- routes/
|   |   |-- services/
|   |
|   |-- server.js
|   |-- package.json
|
|-- docs/
|-- .gitignore
|-- package.json
|-- README.md
```

## Getting Started

### Prerequisites

Install the following before running the project:

- Node.js
- npm
- MongoDB
- Neo4j

You will also need API credentials for the external services used by the application.

### 1. Clone the Repository

```bash
git clone <your-github-repository-url>
cd FinancialIntelligence
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `server` directory.

Add the environment variables required by your backend configuration.

Typical configuration includes:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model

ALPHA_VANTAGE_API_KEY=your_alpha_vantage_api_key
MARKETAUX_API_TOKEN=your_marketaux_api_token

NEO4J_URI=your_neo4j_uri
NEO4J_USERNAME=your_neo4j_username
NEO4J_PASSWORD=your_neo4j_password

CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
```

Use the actual variable names expected by your backend configuration. The example above is illustrative; check your source code before configuring it.

Never commit real API keys, passwords, JWT secrets, or `.env` files.

### 4. Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### 5. Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

### 6. Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 7. Start the Frontend

From the `client` directory:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## API Documentation

FinancialAI provides interactive API documentation through Swagger.

When the backend is running, open:

```text
http://localhost:5000/api-docs
```

Use Swagger to explore available endpoints and test API requests.

Protected endpoints require a valid JWT bearer token.

## Current MVP Scope

The current MVP focuses on:

- Bitcoin (BTCUSDT) cryptocurrency market data.
- Gold (GOLD) commodity data.
- Silver (SILVER) commodity data.
- WTI crude oil commodity data.
- Historical market analysis.
- Statistical risk signals.
- AI-powered market investigations.
- Related financial news retrieval.
- JWT-based user authentication.

## Important Notes

- FinancialAI is an informational market intelligence project.
- It does not execute trades or manage user investments.
- It does not provide personalized investment recommendations.
- AI-generated explanations should be interpreted alongside the underlying evidence.
- Commodity data availability and update frequency depend on the external data provider.
- Volume-based analysis may be unavailable for some commodity datasets.

## Future Improvements

Potential future improvements include:

- Expanding supported market assets.
- Improving market-data refresh reliability.
- Enhancing historical analysis and signal validation.
- Improving investigation evidence and retrieval quality.
- Deployment and production security hardening.
- Automated testing and monitoring.

## Author

**Vineet Vishwakarma**

B.Tech – Information Technology

## License

This project is currently a development project. A license can be added when the repository's distribution terms are decided.
