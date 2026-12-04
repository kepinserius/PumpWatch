# PumpWatch - Project Description for Interview

PumpWatch is a memecoin momentum and risk scanner that has been specifically designed for the Solana ecosystem. The platform's primary purpose is to continuously monitor market activity across decentralized exchanges, identify potential momentum shifts before they become mainstream, and provide transparent risk assessments for different tokens — all without executing any trades or giving financial advice.

I built PumpWatch as a read-only research tool because I wanted to create something that helps traders make more informed decisions without introducing the complexity and risk of automated execution. The system works by ingesting real-time market data from DexScreener's API, which provides information about token prices, liquidity pools, trading volumes, buy/sell counts, and price changes across multiple time windows.

Once the market data is ingested, the system runs two parallel analysis engines. 

The first is the **momentum scoring engine**, which uses a weighted rule-based algorithm to evaluate each token across six distinct components:

1. **Volume Growth (25% weight)** — Compares 1-hour volume to the expected average (24h/24). A score of 1.0 means volume is 3x higher than average, normalized to 100%.

2. **Buy Pressure (20% weight)** — Ratio of buy transactions to total transactions. A ratio of 0.75 means 75% of trades are buys, resulting in a 75/100 score.

3. **Liquidity Quality (20% weight)** — Tiered scoring based on absolute liquidity: $100k+ = 100, $50k-$99k = 80, $10k-$49k = 60, $5k-$9.9k = 40, below $5k = 20.

4. **Activity Growth (15% weight)** — Similar to volume growth but based on transaction count rather than dollar volume.

5. **Price Momentum (10% weight)** — Tiered scoring of 1-hour price change: +50%+ = 100, +20% = 80, +10% = 60, 0-10% = 40, -10% to 0 = 30, below -10% = 10.

6. **Pool Quality (10% weight)** — Placeholder for future pool age analysis (currently returns 50% as unknown).

After calculating all six components, the engine applies **coverage-aware normalization**: it sums weights only for components where data is available, computes the weighted average, then scales to 0-100. If no data is available, it returns a score of zero with coverage of zero — never fabricating data.

The output is a momentum score between zero and one hundred, along with detailed breakdowns of how that score was calculated so users can understand exactly why a token received its rating.

The second engine is the risk assessment system, which performs hard-stop checks and risk flagging. It verifies minimum liquidity thresholds, checks for data quality issues like stale prices, evaluates pool age (since very new pools carry different risk profiles), and monitors for concentration risks in token distribution. Importantly, hard-blocked tokens never appear in watchlists regardless of how high their momentum score might be — this ensures the risk-first principle is always enforced.

For users who want to understand the historical context of a token they're evaluating, I implemented a comprehensive historical archive. The system automatically snapshots momentum scores and risk assessments every hour and retains this data for ninety days. This enables me and users to chart how a token's momentum and risk profile have evolved over time, providing valuable context that a single snapshot cannot provide.

The platform also features an advanced alert system where users can create custom alert rules. These rules can be global, applying to all tokens, or specific to individual tokens. Users can set thresholds for momentum score, maximum acceptable risk level, minimum liquidity, and configure cooldown periods to avoid alert spam. When conditions are met, alerts are sent via Telegram with full context about why the alert triggered.

To help users evaluate whether the alert system is actually useful, I built a backtesting engine that simulates trading strategies against historical data. Given a start and end date, it replays all signals that would have been generated during that period, applies configurable trading fees and slippage, and calculates metrics like win rate, average return, maximum drawdown, and generates an equity curve. This allows for objective evaluation of the system's performance before relying on it for live decision making.

The technology stack reflects a focus on reliability and maintainability. The backend is built with Python 3.12 and FastAPI, using PostgreSQL for data storage with asyncpg for efficient asynchronous database operations. The frontend uses Next.js 15 with TypeScript and TanStack Query for data fetching, Recharts for visualization, and Tailwind CSS for styling. Background workers handle continuous scanning, data archiving, and analytics aggregation without blocking the main API.

One important architectural decision was keeping all scoring logic server-side. The frontend never recalculates scores — it only displays what the backend computes. This ensures consistency and prevents manipulation of the scoring system.

Currently PumpWatch is operating in a production-like environment where it continuously scans for new tokens, generates signals, and provides historical analytics. The platform has reached what I consider a solid MVP stage, but there are clear paths for future development including multi-chain support beyond Solana, more sophisticated machine learning models trained on historical performance data, and enhanced analytics features like correlation analysis between different tokens.

What makes PumpWatch unique is not just that it exists, but that it was designed from the beginning with transparency and explainability as core principles — every score, every risk flag, every alert must have a clear, auditable explanation. This approach has allowed me to iterate quickly while maintaining user trust in the system's outputs.
