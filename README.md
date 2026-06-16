# 🏈 Fantasy Football Agent

AI-powered PPR fantasy football analysis using live NFL data and Claude.

## Project Structure

```
fantasy-football-agent/
├── backend/
│   ├── main.py          # FastAPI application & routes
│   ├── agent.py         # Claude AI analyst agent
│   ├── sleeper.py       # Sleeper API client (stats, search, trending)
│   ├── scraper.py       # News scraper (FantasyPros + Rotowire)
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── App.jsx             # Root component & layout
    │   ├── App.css             # All styles
    │   ├── api.js              # Backend API client
    │   └── components/
    │       ├── PlayerSearch.jsx   # Search bar with position filters
    │       ├── TrendingPanel.jsx  # Sidebar with trending adds
    │       └── AnalysisCard.jsx   # Full player analysis display
    ├── vite.config.js           # Vite + proxy to backend
    └── package.json
```

## Architecture

```
React Frontend (Vite, port 5173)
        │  /api/* (proxied)
        ▼
FastAPI Backend (Uvicorn, port 8000)
    ├── GET /api/search?q=...&position=...
    ├── GET /api/player/:id          ← triggers Claude agent
    ├── GET /api/trending
    └── GET /api/health
        │
        ├── Sleeper API (free, no key) — player DB, stats, trending
        ├── FantasyPros scraper        — latest player news
        ├── Rotowire scraper           — injury reports
        └── Anthropic Claude           — expert PPR analysis
```

## Quick Start

### 1. Backend

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Add your Anthropic API key
cp .env.example .env
# Edit .env and set: ANTHROPIC_API_KEY=sk-ant-...

# Start server (loads all NFL player data on first run, ~10s)
uvicorn main:app --reload --port 8000
```

The backend loads ~4,000 NFL players + two seasons of stats from the Sleeper API on startup. This takes ~5–10 seconds.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

The Vite dev server automatically proxies `/api/*` requests to `http://localhost:8000`.

## Features

- **Player Search** — search any active NFL player by name, filter by position (QB/RB/WR/TE/K/DEF)
- **PPR Projection** — weekly floor / average / ceiling with Claude's reasoning
- **Injury Risk** — LOW / MEDIUM / HIGH / CRITICAL with contextual notes
- **Boom/Bust Meter** — probability bars with volatility analysis
- **Key Factors** — 3 expert insights per player
- **Draft Recommendation** — MUST_DRAFT → AVOID scale
- **Live Trending** — real-time Sleeper add activity (last 48h)
- **News Feed** — scraped from FantasyPros + Rotowire
- **Analysis Caching** — 1-hour in-memory cache to avoid redundant Claude calls

## API Reference

```
GET /api/health
GET /api/search?q={name}&position={QB|RB|WR|TE|K|DEF|ALL}
GET /api/player/{player_id}
GET /api/trending?limit=15
```

## Production Build

```bash
cd frontend && npm run build
# Serve dist/ as static files from your FastAPI backend
# or deploy to Vercel/Netlify; set VITE_API_BASE to your backend URL
```
