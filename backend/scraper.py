import httpx
import asyncio
from bs4 import BeautifulSoup

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}


def _slug(name: str) -> str:
    return name.lower().replace(" ", "-").replace("'", "").replace(".", "").replace("'", "")


async def _fetch(url: str) -> str | None:
    try:
        async with httpx.AsyncClient(timeout=10, headers=HEADERS, follow_redirects=True) as c:
            r = await c.get(url)
            if r.status_code == 200:
                return r.text
    except Exception:
        pass
    return None


async def scrape_fantasypros(player_name: str) -> list[str]:
    html = await _fetch(f"https://www.fantasypros.com/nfl/players/{_slug(player_name)}.php")
    if not html:
        return []
    soup = BeautifulSoup(html, "html.parser")
    items = []
    for el in soup.select(".news-item, .player-news-item, article.news")[:5]:
        t = el.get_text(separator=" ", strip=True)
        if len(t) > 40:
            items.append(t[:400])
    if not items:
        for p in soup.select("p"):
            t = p.get_text(strip=True)
            if len(t) > 60 and any(
                kw in t.lower()
                for kw in ["season", "week", "injury", "target", "snap", "trade", "sign", "touch"]
            ):
                items.append(t[:400])
                if len(items) >= 4:
                    break
    return items


async def scrape_rotowire(player_name: str) -> list[str]:
    html = await _fetch(f"https://www.rotowire.com/football/player/{_slug(player_name)}-1")
    if not html:
        return []
    soup = BeautifulSoup(html, "html.parser")
    items = []
    for el in soup.select(".news-update, .player-news p, .article-body p")[:4]:
        t = el.get_text(separator=" ", strip=True)
        if len(t) > 50:
            items.append(t[:400])
    return items


async def get_player_news(player_name: str) -> list[str]:
    results = await asyncio.gather(
        scrape_fantasypros(player_name),
        scrape_rotowire(player_name),
        return_exceptions=True,
    )
    combined = []
    for r in results:
        if isinstance(r, list):
            combined.extend(r)
    # Deduplicate
    seen, unique = set(), []
    for item in combined:
        key = item[:60].lower()
        if key not in seen:
            seen.add(key)
            unique.append(item)
    return unique[:6]
