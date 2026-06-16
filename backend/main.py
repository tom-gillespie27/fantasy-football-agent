import asyncio
import time
import os
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from sleeper import (
    get_all_players,
    get_player_stats,
    get_trending_players,
    search_players,
    build_player_profile,
    POSITIONS,
)
from scraper import get_player_news
from agent import analyze_player

load_dotenv()

app = FastAPI(title="Fantasy Football Agent API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ── In-memory store ──────────────────────────────────────────────────────────
_db: dict = {}          # player_id -> player object
_stats_2024: dict = {}
_stats_2023: dict = {}
_cache: dict = {}       # analysis cache
_loaded_at: float = 0


async def ensure_data():
    global _db, _stats_2024, _stats_2023, _loaded_at
    if _db and (time.time() - _loaded_at) < 21_600:   # 6-hour TTL
        return
    print("[startup] Fetching Sleeper data …")
    _db, _stats_2024, _stats_2023 = await asyncio.gather(
        get_all_players(),
        get_player_stats("2024"),
        get_player_stats("2023"),
    )
    _loaded_at = time.time()
    print(f"[startup] Loaded {len(_db):,} players")


@app.on_event("startup")
async def on_startup():
    await ensure_data()


# ── Routes ───────────────────────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    return {"status": "ok", "players_loaded": len(_db), "stats_seasons": ["2023", "2024"]}


@app.get("/api/search")
async def search(
    q: str = Query(..., min_length=2, description="Player name query"),
    position: Optional[str] = Query(None, description="Filter by position: QB/RB/WR/TE/K/DEF/ALL"),
):
    await ensure_data()
    players = search_players(q, _db, position)
    return [
        {
            "player_id": p["player_id"],
            "name": f"{p.get('first_name', '')} {p.get('last_name', '')}".strip(),
            "position": p.get("position"),
            "team": p.get("team", "FA"),
            "age": p.get("age"),
            "injury_status": p.get("injury_status"),
            "depth_chart_order": p.get("depth_chart_order"),
        }
        for p in players
    ]


@app.get("/api/player/{player_id}")
async def get_player(player_id: str):
    """Full profile + AI analysis for a single player."""
    await ensure_data()

    # Cache hit
    if player_id in _cache and (time.time() - _cache[player_id]["ts"]) < 3600:
        return _cache[player_id]["data"]

    raw = _db.get(player_id)
    if not raw:
        raise HTTPException(status_code=404, detail="Player not found")

    raw["player_id"] = player_id
    name = f"{raw.get('first_name', '')} {raw.get('last_name', '')}".strip()

    profile, news = await asyncio.gather(
        asyncio.to_thread(build_player_profile, raw, _stats_2024, _stats_2023),
        get_player_news(name),
    )

    try:
        analysis = await analyze_player(profile, news)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Agent error: {exc}")

    result = {"profile": profile, "news": news, "analysis": analysis}
    _cache[player_id] = {"data": result, "ts": time.time()}
    return result


@app.get("/api/trending")
async def trending(limit: int = Query(15, ge=1, le=30)):
    """Top trending player adds on Sleeper (last 48 h)."""
    await ensure_data()
    raw_list = await get_trending_players(limit=limit + 10)
    out = []
    for item in raw_list:
        pid = str(item.get("player_id", ""))
        p = _db.get(pid)
        if not p or p.get("position") not in POSITIONS:
            continue
        out.append(
            {
                "player_id": pid,
                "name": f"{p.get('first_name', '')} {p.get('last_name', '')}".strip(),
                "position": p.get("position"),
                "team": p.get("team", "FA"),
                "age": p.get("age"),
                "injury_status": p.get("injury_status"),
                "add_count": item.get("count", 0),
            }
        )
        if len(out) >= limit:
            break
    return out
