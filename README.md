# Cronkite

A personalized AI research feed. Pulls papers from arXiv and Hugging Face Daily Papers, lets you rate them, and re-ranks your feed based on what you actually care about.

## How it works

- **Backend** (FastAPI): fetches and deduplicates papers from arXiv (cs.AI, cs.LG, cs.CL, cs.CV, and more) and HF Daily Papers, caches results for 30 minutes, and serves them via `/api/feed`.
- **Frontend** (Next.js): displays papers as cards, lets you rate each one (🔥 love it / 👍 relevant / 👎 skip), and stores your profile in `localStorage`. Ratings update per-tag weights that influence ranking on subsequent visits.

## Quickstart

**Prerequisites:** Python 3.11+, Node.js 18+

```bash
# 1. Set up the Python backend
cd backend
python -m venv venv
venv/bin/pip install -r requirements.txt
cd ..

# 2. Install frontend dependencies
cd frontend
npm install
cd ..

# 3. Start both servers
./start.sh
```

Open [http://localhost:3000](http://localhost:3000).

## Running individually

```bash
# Backend only (port 8000)
cd backend && venv/bin/uvicorn main:app --reload

# Frontend only (port 3000)
cd frontend && npm run dev
```

## Features

- **Categories:** filter by LLMs, RL, Vision, Systems, Theory, Infra
- **Sort modes:** Personalized (tag-weighted ranking) or Top (raw score)
- **Rating system:** 🔥 / 👍 / 👎 votes adjust per-tag weights stored locally
- **Profile panel:** view your accumulated tag weights and rated items
- **Signal bar:** shows how much personalization signal you've built up

## API

| Endpoint | Description |
|---|---|
| `GET /api/feed` | Returns ranked list of `FeedItem` objects |
| `GET /api/health` | Health check; reports whether feed is cached |

## Tech stack

- **Backend:** FastAPI, httpx, feedparser, python-dateutil, uvicorn
- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS 4

## License

See [LICENSE](LICENSE).
