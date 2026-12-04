# Demo Guide - PumpWatch

## Persiapan Demo (10 menit)

### 1. Pastikan PostgreSQL Running
```bash
sudo systemctl start postgresql
createdb pumpwatch
psql -d pumpwatch -f backend/migrations/001_initial_schema.sql
psql -d pumpwatch -f backend/migrations/003_post_mvp_features.sql
```

### 2. Setup Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
# Edit .env dengan database URL yang benar
uvicorn pumpwatch.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Setup Frontend (Terminal Baru)
```bash
cd frontend
npm install
npm run dev
```

### 4. Verifikasi
- Backend: `http://localhost:8000/ready` — should show 66+ tokens
- Frontend: `http://localhost:3000` — dashboard should load

---

## Alur Presentasi Demo (15 menit)

### Bagian 1: Overview & Data Ingestion (3 menit)

**Slide 1: Introduction**
- "PumpWatch is a memecoin momentum and risk scanner for Solana"
- "It helps traders identify potential momentum shifts with transparent risk assessment"

**Demo:**
1. Buka `http://localhost:8000/docs` — show FastAPI documentation
2. Run `GET /ready` — explain background workers:
   - Scanner: scans new tokens every 5 minutes
   - Archiver: archives momentum/risk every 60 minutes
   - Analytics: computes aggregates every 60 minutes

3. Run `GET /api/v1/tokens?limit=5` — show tokens sudah ter-scanned
4. Explain: "This data comes from DexScreener API, ingested automatically"

---

### Bagian 2: Scoring & Risk Engine (4 menit)

**Slide 2: Momentum Scoring Algorithm**
- Show the 6 components with weights:
  - Volume Growth (25%)
  - Buy Pressure (20%)
  - Liquidity Quality (20%)
  - Activity Growth (15%)
  - Price Momentum (10%)
  - Pool Quality (10%)

**Demo:**
1. Pick a token dari watchlist (contoh: EPjFWdd5...)
2. Run `GET /api/v1/tokens/solana/EPjFWdd5.../score`
3. Explain the response:
   - `momentum.score`: total score 0-100
   - `momentum.components`: breakdown per komponen
   - `risk.level`: low/medium/high/critical
   - `risk.flags`: detailed risk checks
   - `data_coverage`: percentage of available data

4. Run `GET /api/v1/tokens/solana/EPjFWdd5.../snapshots` — show historical data
5. Explain: "We store hourly snapshots for analysis"

---

### Bagian 3: Historical Archive & Analytics (3 menit)

**Slide 3: Historical Analysis**
- "We archive momentum/risk snapshots every hour"
- "Retained for 90 days for trend analysis"

**Demo:**
1. Run `GET /api/v1/tokens/solana/EPjFWdd5.../momentum-history?hours=24`
   - Show chart of score changes over time
2. Run `GET /api/v1/tokens/solana/EPjFWdd5.../risk-history?hours=24`
   - Show risk level changes
3. Run `GET /api/v1/analytics/overview`
   - Show aggregate stats: total tokens, avg momentum, risk distribution
4. Run `GET /api/v1/analytics/top-tokens?category=high_momentum&limit=5`
   - Show top performing tokens

---

### Bagian 4: Alert System (3 menit)

**Slide 4: Alert Rules**
- "Users can create custom alert rules"
- "Per-token or global rules with cooldown per pair"
- "Priority levels: low/normal/high"

**Demo:**
1. Buka `http://localhost:3000/settings/alerts`
2. Show dashboard — list alert rules
3. Explain features:
   - Create global rule: apply to all tokens
   - Create per-token rule: override global untuk specific token
   - Configurable: momentum threshold, risk level, cooldown, priority

4. (Opsional) Buat test rule:
   - Name: "Test High Momentum"
   - Threshold: 70
   - Cooldown: 1 minute
5. Explain: "When a token hits threshold, alert trigger dan kirim ke Telegram"

---

### Bagian 5: Backtesting Engine (2 menit)

**Slide 5: Backtesting**
- "Validate alert system dengan historical data"
- "Simulate trades dengan fees & slippage"
- "Metrics: win rate, avg return, equity curve"

**Demo:**
1. Buka `http://localhost:3000/backtest`
2. Run backtest:
   - Name: "Test 7 Days"
   - Start: 7 hari lalu
   - End: today
   - Exit: 4 hours
   - Fee: 1%, Slippage: 0.5%
3. Klik "Run Backtest"
4. Show results:
   - Total trades: X
   - Win rate: X%
   - Equity curve chart
   - PnL distribution
5. Explain: "This helps validate whether the system is useful before relying on it"

---

### Bagian 6: Summary & Q&A (1 menit)

**Key Takeaways:**
1. Real-time scanning dari DexScreener
2. Rule-based scoring (6 components, weighted)
3. Transparent risk assessment
4. Historical archive untuk trend analysis
5. Custom alert system dengan cooldown
6. Backtesting untuk validation

**Tech Stack:**
- Frontend: Next.js 15 + TypeScript + Recharts
- Backend: Python + FastAPI
- Database: PostgreSQL
- Background Workers: asyncio background tasks

---

## Troubleshooting

### Backend tidak jalan
- Check: `psql -d pumpwatch -c "SELECT COUNT(*) FROM tokens"` — should be 66+
- Logs: `tail -f logs/pumpwatch.log`

### Frontend tidak load
- Check: `curl http://localhost:8000/ready` — backend must be running
- Next.js logs di terminal frontend

### Tidak ada data
- Trigger manual scan: `POST /api/v1/admin/scan?chain=solana` (header: api_key)
- Atau tunggu background scanner (5 menit interval)
