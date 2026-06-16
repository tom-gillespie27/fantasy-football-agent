import httpx
import asyncio
from typing import Optional

BASE = "https://api.sleeper.app/v1"
POSITIONS = {"QB", "RB", "WR", "TE", "K", "DEF"}


async def get_all_players() -> dict:
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.get(f"{BASE}/players/nfl")
        r.raise_for_status()
        return r.json()


async def get_player_stats(season: str, week: int = 10) -> dict:
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.get(f"{BASE}/stats/nfl/{season}/{week}?season_type=regular")
        r.raise_for_status()
        return r.json()


async def get_trending_players(lookback_hours: int = 48, limit: int = 20) -> list:
    async with httpx.AsyncClient(timeout=15) as c:
        r = await c.get(
            f"{BASE}/players/nfl/trending/add"
            f"?lookback_hours={lookback_hours}&limit={limit}"
        )
        r.raise_for_status()
        return r.json()


def search_players(query: str, all_players: dict, position: Optional[str] = None) -> list[dict]:
    q = query.lower().strip()
    results = []
    for pid, p in all_players.items():
        if not p.get("active"):
            continue
        pos = p.get("position", "")
        if pos not in POSITIONS:
            continue
        if position and position != "ALL" and pos != position:
            continue
        full = f"{p.get('first_name', '')} {p.get('last_name', '')}".lower()
        if q in full:
            results.append({**p, "player_id": pid})
    results.sort(key=lambda x: x.get("search_rank") or 9999)
    return results[:10]


def build_player_profile(player: dict, stats_2024: dict, stats_2023: dict) -> dict:
    pid = player.get("player_id", "")

    def extract(stats: dict) -> dict:
        raw = stats.get(pid, {})
        return {
            "pts_ppr": round(raw.get("pts_ppr", 0), 1),
            "rec": raw.get("rec", 0),
            "rec_tgt": raw.get("rec_tgt", 0),
            "rec_yd": raw.get("rec_yd", 0),
            "rec_td": raw.get("rec_td", 0),
            "rush_att": raw.get("rush_att", 0),
            "rush_yd": raw.get("rush_yd", 0),
            "rush_td": raw.get("rush_td", 0),
            "pass_yd": raw.get("pass_yd", 0),
            "pass_td": raw.get("pass_td", 0),
        }

    return {
        "player_id": pid,
        "name": f"{player.get('first_name', '')} {player.get('last_name', '')}".strip(),
        "position": player.get("position", ""),
        "team": player.get("team", "FA"),
        "age": player.get("age"),
        "years_exp": player.get("years_exp", 0),
        "injury_status": player.get("injury_status"),
        "injury_notes": player.get("injury_notes"),
        "status": player.get("status", "Active"),
        "depth_chart_position": player.get("depth_chart_position"),
        "depth_chart_order": player.get("depth_chart_order"),
        "college": player.get("college"),
        "stats_2024": extract(stats_2024),
        "stats_2023": extract(stats_2023),
    }
