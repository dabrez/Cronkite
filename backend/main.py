import asyncio
import hashlib
import json
import logging
import os
import re
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

import feedparser
import httpx
import google.generativeai as genai
from dateutil import parser as dateparser
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ValidationError

logger = logging.getLogger("cronkite")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    api_key = os.environ.get("GEMINI_API_KEY")
    if api_key:
        genai.configure(api_key=api_key)
    yield


app = FastAPI(title="Cronkite API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_cache: dict = {}
CACHE_TTL = 1800  # 30 minutes

_explain_cache: dict = {}
EXPLAIN_TTL = 86400  # 24h — explanations are stable


class Prerequisite(BaseModel):
    concept: str
    description: str


class ExplainResult(BaseModel):
    simple: str
    intermediate: str
    technical: str
    prerequisites: list[Prerequisite]


class FeedItem(BaseModel):
    id: str
    type: str  # paper | blog | release
    title: str
    venue: str
    date: str
    authors: str
    abstract: str
    tags: list[str]
    score: int
    citations: Optional[int] = None
    url: str
    arxiv_id: Optional[str] = None


ARXIV_CATEGORIES = [
    "cs.AI", "cs.LG", "cs.CL", "cs.CV",
    "cs.RO", "cs.DC", "cs.AR", "stat.ML", "cs.NE",
]

CATEGORY_MAP = {
    "cs.CL": "LLMs",
    "cs.AI": "LLMs",
    "cs.LG": "LLMs",
    "cs.CV": "Vision",
    "cs.DC": "Systems",
    "cs.AR": "Systems",
    "stat.ML": "Theory",
}

KEYWORD_TAGS = {
    "LLMs": [
        "language model", "llm", "gpt", "transformer", "bert", "instruction",
        "rlhf", "alignment", "chat", "token", "attention", "fine-tun",
        "pre-train", "foundation model", "large model",
    ],
    "RL": [
        "reinforcement learning", "reward", "policy gradient", "q-learning",
        "actor-critic", "markov", "ppo", "dpo", "grpo", "agent", "bandit",
        "exploration", "value function",
    ],
    "Vision": [
        "diffusion", "image", "video", "visual", "vision", "generation",
        "stable diffusion", "vae", "gan", "multimodal", "clip", "vit",
        "object detection", "segmentation",
    ],
    "Systems": [
        "gpu", "cuda", "training", "distributed", "parallelism", "memory",
        "throughput", "hardware", "accelerat", "mfu", "pipeline", "tensor",
    ],
    "Infra": [
        "serving", "deployment", "latency", "vllm", "inference engine",
        "quantiz", "batch", "kv cache", "prefix caching", "speculative",
    ],
    "Theory": [
        "convergence", "bound", "regret", "complexity", "proof", "theorem",
        "sample complexity", "generalization", "pac ", "statistical",
    ],
}


def infer_tags(text: str, primary_cat: str = "") -> list[str]:
    text_lower = text.lower()
    tags = set()

    if primary_cat in CATEGORY_MAP:
        tags.add(CATEGORY_MAP[primary_cat])

    for tag, keywords in KEYWORD_TAGS.items():
        if any(kw in text_lower for kw in keywords):
            tags.add(tag)

    return list(tags) if tags else ["LLMs"]


def relative_date(dt: datetime) -> str:
    now = datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    diff = now - dt
    hours = diff.total_seconds() / 3600
    if hours < 1:
        return "just now"
    if hours < 24:
        return f"{int(hours)}h ago"
    days = int(hours / 24)
    if days == 1:
        return "1d ago"
    if days < 7:
        return f"{days}d ago"
    return f"{days // 7}w ago"


def stable_id(source: str, key: str) -> str:
    return hashlib.md5(f"{source}:{key}".encode()).hexdigest()[:12]


async def fetch_arxiv() -> list[FeedItem]:
    query = "+OR+".join(f"cat:{c}" for c in ARXIV_CATEGORIES)
    url = (
        f"http://export.arxiv.org/api/query"
        f"?search_query={query}"
        f"&sortBy=submittedDate&sortOrder=descending&max_results=60"
    )
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(url)
    feed = await asyncio.to_thread(feedparser.parse, resp.text)

    items = []
    for i, entry in enumerate(feed.entries):
        try:
            arxiv_id = entry.id.split("/abs/")[-1] if "/abs/" in entry.id else entry.id
            primary_cat = entry.get("arxiv_primary_category", {}).get("term", "")
            authors_list = [a.name for a in entry.get("authors", [])]
            authors_str = (
                f"{authors_list[0]} et al." if len(authors_list) > 2
                else " & ".join(authors_list) if authors_list
                else "Unknown"
            )
            venue_cat = primary_cat or ARXIV_CATEGORIES[0]
            abstract = re.sub(r"\s+", " ", entry.summary.strip())
            title = re.sub(r"\s+", " ", entry.title.strip())
            published = dateparser.parse(entry.published)
            tags = infer_tags(title + " " + abstract, primary_cat)
            score = max(1, 1000 - i * 15)

            items.append(FeedItem(
                id=stable_id("arxiv", arxiv_id),
                type="paper",
                title=title,
                venue=f"arXiv · {venue_cat}",
                date=relative_date(published),
                authors=authors_str,
                abstract=abstract[:400],
                tags=tags,
                score=score,
                citations=None,
                url=f"https://arxiv.org/abs/{arxiv_id}",
                arxiv_id=arxiv_id,
            ))
        except Exception:
            logger.exception("Failed to parse arXiv entry %d", i)
            continue

    return items


async def fetch_hf_daily_papers() -> list[FeedItem]:
    url = "https://huggingface.co/api/daily_papers"
    async with httpx.AsyncClient(timeout=20, headers={"User-Agent": "Cronkite/1.0"}) as client:
        resp = await client.get(url)
    if resp.status_code != 200:
        return []

    data = resp.json()
    items = []
    for i, paper in enumerate(data[:30]):
        try:
            p = paper.get("paper", paper)
            title = p.get("title", "").strip()
            if not title:
                continue
            arxiv_id = p.get("id", "")
            abstract = p.get("summary", "")[:400]
            authors_list = [a.get("name", "") for a in p.get("authors", [])[:3]]
            authors_str = (
                f"{authors_list[0]} et al." if len(authors_list) > 2
                else " & ".join(authors_list) if authors_list
                else "Unknown"
            )
            published_at = paper.get("publishedAt") or p.get("publishedAt")
            if published_at:
                dt = dateparser.parse(published_at)
            else:
                dt = datetime.now(timezone.utc)
            upvotes = paper.get("numComments", 0) + paper.get("upvotes", 0)
            tags = infer_tags(title + " " + abstract)

            items.append(FeedItem(
                id=stable_id("hf", arxiv_id or title),
                type="paper",
                title=title,
                venue="HF Daily Papers",
                date=relative_date(dt),
                authors=authors_str,
                abstract=abstract,
                tags=tags,
                score=max(1, upvotes * 10 + (30 - i) * 20),
                citations=None,
                url=f"https://huggingface.co/papers/{arxiv_id}" if arxiv_id else "https://huggingface.co/papers",
                arxiv_id=arxiv_id or None,
            ))
        except Exception:
            logger.exception("Failed to parse HF paper %d", i)
            continue

    return items


def deduplicate(items: list[FeedItem]) -> list[FeedItem]:
    seen_ids: set[str] = set()
    seen_titles: set[str] = set()
    out = []
    for item in items:
        title_key = re.sub(r"\W+", "", item.title.lower())[:60]
        if item.arxiv_id and item.arxiv_id in seen_ids:
            continue
        if title_key in seen_titles:
            continue
        if item.arxiv_id:
            seen_ids.add(item.arxiv_id)
        seen_titles.add(title_key)
        out.append(item)
    return out


@app.get("/api/feed", response_model=list[FeedItem])
async def get_feed():
    cache_key = "feed"
    now = time.time()
    if cache_key in _cache and now - _cache[cache_key]["ts"] < CACHE_TTL:
        return _cache[cache_key]["data"]

    try:
        arxiv_items, hf_items = await asyncio.gather(
            fetch_arxiv(),
            fetch_hf_daily_papers(),
            return_exceptions=True,
        )
        if isinstance(arxiv_items, Exception):
            arxiv_items = []
        if isinstance(hf_items, Exception):
            hf_items = []

        all_items = deduplicate(hf_items + arxiv_items)
        _cache[cache_key] = {"ts": now, "data": all_items}
        return all_items
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/explain/{item_id}", response_model=ExplainResult)
async def explain_paper(item_id: str):
    now = time.time()
    if item_id in _explain_cache and now - _explain_cache[item_id]["ts"] < EXPLAIN_TTL:
        return _explain_cache[item_id]["data"]

    feed_data = _cache.get("feed", {}).get("data")
    if not feed_data:
        feed_data = await get_feed()
    item = next((i for i in feed_data if i.id == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Paper not found.")

    if not os.environ.get("GEMINI_API_KEY"):
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY not configured.")

    model = genai.GenerativeModel("gemini-2.0-flash")
    prompt = f"""Research paper title: {item.title}
Abstract: {item.abstract}

Produce three explanations at different reading levels plus prerequisite concepts. Respond with ONLY valid JSON, no markdown:
{{
  "simple": "2-3 sentences, zero jargon, for someone with no technical background",
  "intermediate": "3-4 sentences for someone technically literate but new to AI/ML",
  "technical": "3-4 sentences for someone with ML basics, focusing on the key contribution",
  "prerequisites": [
    {{"concept": "name", "description": "one sentence: what it is and why it matters for this paper"}},
    {{"concept": "name", "description": "..."}},
    {{"concept": "name", "description": "..."}}
  ]
}}"""

    try:
        response = await model.generate_content_async(prompt)
        raw = response.text.strip()
        start = raw.find("{")
        end = raw.rfind("}") + 1
        if start == -1 or end <= start:
            raise ValueError("no JSON object in model response")
        parsed = json.loads(raw[start:end])
        result = ExplainResult(**parsed)
    except (json.JSONDecodeError, ValidationError, ValueError) as e:
        logger.exception("Failed to parse explanation response")
        raise HTTPException(status_code=503, detail=f"Failed to generate explanation: {e}")

    _explain_cache[item_id] = {"ts": now, "data": result}
    return result


@app.get("/api/health")
async def health():
    return {"status": "ok", "cached": "feed" in _cache}
