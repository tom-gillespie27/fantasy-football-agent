import httpx
import json
import os

ANTHROPIC_API = "https://api.anthropic.com/v1/messages"
MODEL = "claude-sonnet-4-6"

SYSTEM_PROMPT = """You are an elite fantasy football analyst with 15+ years of experience, specializing in PPR (Point Per Reception) formats. You have deep knowledge of NFL player trends, team schemes, historical performance, injury patterns, depth charts, and offseason moves.

Respond ONLY with valid JSON — no markdown, no backticks, no preamble:
{
  "summary": "2-3 sentence overall assessment of this player's 2025 fantasy outlook",
  "ppr_projection": {
    "floor": <integer weekly PPR floor>,
    "ceiling": <integer weekly PPR ceiling>,
    "average": <integer realistic weekly average>,
    "reasoning": "1-2 sentences explaining the range"
  },
  "injury_risk": {
    "level": "<LOW | MEDIUM | HIGH | CRITICAL>",
    "reasoning": "Specific reasoning based on age, history, position, injury type"
  },
  "boom_bust": {
    "profile": "<BOOM | BALANCED | BUST | FLOOR>",
    "boom_probability": <integer 0-100>,
    "bust_probability": <integer 0-100>,
    "reasoning": "Explain the volatility — target share, game script, usage, matchup dependency"
  },
  "key_factors": [
    "Factor 1: specific positive or negative factor with context",
    "Factor 2: ...",
    "Factor 3: ..."
  ],
  "comparable_player": "A well-known comparison (e.g. 'Similar to 2022 Tyreek Hill in YAC opportunity')",
  "draft_recommendation": "<MUST_DRAFT | STRONG_VALUE | SOLID_PICK | WAIT_AND_SEE | AVOID>"
}"""


def _build_prompt(profile: dict, news: list[str]) -> str:
    s24 = profile.get("stats_2024", {})
    s23 = profile.get("stats_2023", {})
    news_text = "\n".join(f"- {n}" for n in news) if news else "No recent news available."

    return f"""Analyze this NFL player for the 2025 fantasy football season (PPR scoring):

PLAYER PROFILE:
- Name: {profile.get("name")}
- Position: {profile.get("position")}
- Team: {profile.get("team", "FA")}
- Age: {profile.get("age", "Unknown")}
- Years Experience: {profile.get("years_exp", 0)}
- Depth Chart: {profile.get("depth_chart_position", "Unknown")} (Order: {profile.get("depth_chart_order", "?")})
- Injury Status: {profile.get("injury_status") or "Healthy"}
- Injury Notes: {profile.get("injury_notes") or "None"}

2024 SEASON STATS (mid-season week sample):
- PPR Points: {s24.get("pts_ppr", 0)}
- Receptions / Targets: {s24.get("rec", 0)} / {s24.get("rec_tgt", 0)}
- Receiving Yards / TDs: {s24.get("rec_yd", 0)} / {s24.get("rec_td", 0)}
- Rush Attempts / Yards / TDs: {s24.get("rush_att", 0)} / {s24.get("rush_yd", 0)} / {s24.get("rush_td", 0)}
- Pass Yards / TDs: {s24.get("pass_yd", 0)} / {s24.get("pass_td", 0)}

2023 SEASON STATS (mid-season week sample):
- PPR Points: {s23.get("pts_ppr", 0)}
- Receptions / Targets: {s23.get("rec", 0)} / {s23.get("rec_tgt", 0)}
- Receiving Yards / TDs: {s23.get("rec_yd", 0)} / {s23.get("rec_td", 0)}
- Rush Attempts / Yards: {s23.get("rush_att", 0)} / {s23.get("rush_yd", 0)}

RECENT NEWS & INJURY REPORTS:
{news_text}

Provide your expert 2025 PPR fantasy analysis as JSON only."""


async def analyze_player(profile: dict, news: list[str]) -> dict:
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["x-api-key"] = api_key

    payload = {
        "model": MODEL,
        "max_tokens": 1000,
        "system": SYSTEM_PROMPT,
        "messages": [{"role": "user", "content": _build_prompt(profile, news)}],
    }

    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(ANTHROPIC_API, json=payload, headers=headers)
        r.raise_for_status()
        data = r.json()

    raw = data["content"][0]["text"].strip()
    # Strip accidental markdown fences
    if raw.startswith("```"):
        parts = raw.split("```")
        raw = parts[1].lstrip("json").strip() if len(parts) > 1 else raw
    return json.loads(raw.rstrip("```").strip())
