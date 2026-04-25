#!/usr/bin/env bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "Starting Cronkite..."

# Backend
(cd "$ROOT/backend" && venv/bin/uvicorn main:app --port 8000 --reload) &
BACKEND_PID=$!

# Frontend
(cd "$ROOT/frontend" && npm run dev -- --port 3000) &
FRONTEND_PID=$!

echo ""
echo "  Backend:  http://localhost:8000"
echo "  Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
