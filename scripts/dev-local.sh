#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

BACKEND_PID=""
FRONTEND_PID=""
OLLAMA_PID=""
STARTED_OLLAMA=0

cleanup() {
  echo ""
  echo "Stopping DressMeAI services..."

  if [[ -n "${FRONTEND_PID}" ]] && kill -0 "${FRONTEND_PID}" 2>/dev/null; then
    kill "${FRONTEND_PID}" 2>/dev/null || true
  fi
  if [[ -n "${BACKEND_PID}" ]] && kill -0 "${BACKEND_PID}" 2>/dev/null; then
    kill "${BACKEND_PID}" 2>/dev/null || true
  fi
  if [[ "${STARTED_OLLAMA}" -eq 1 ]] && [[ -n "${OLLAMA_PID}" ]] && kill -0 "${OLLAMA_PID}" 2>/dev/null; then
    kill "${OLLAMA_PID}" 2>/dev/null || true
  fi
}

trap cleanup EXIT INT TERM

if ! command -v ollama >/dev/null 2>&1; then
  echo "Error: 'ollama' no esta instalado o no esta en PATH."
  exit 1
fi

if ! python3 -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 10) else 1)" >/dev/null 2>&1; then
  echo "Error: se requiere Python 3.10+ para el backend."
  echo "Version detectada: $(python3 --version 2>/dev/null || echo 'desconocida')"
  exit 1
fi

echo "Checking Ollama..."
if ! curl -sf "http://localhost:11434/api/tags" >/dev/null; then
  echo "Ollama no esta corriendo, iniciando 'ollama serve'..."
  ollama serve >/tmp/dressmeai-ollama.log 2>&1 &
  OLLAMA_PID=$!
  STARTED_OLLAMA=1

  for _ in $(seq 1 30); do
    if curl -sf "http://localhost:11434/api/tags" >/dev/null; then
      break
    fi
    sleep 1
  done
fi

if ! curl -sf "http://localhost:11434/api/tags" >/dev/null; then
  echo "Error: Ollama no responde en http://localhost:11434."
  echo "Tip: revisa /tmp/dressmeai-ollama.log"
  exit 1
fi

echo "Ensuring backend Python dependencies..."
if ! python3 -c "import fastapi,uvicorn,sqlalchemy,httpx,pydantic" >/dev/null 2>&1; then
  python3 -m pip install -r backend/requirements.txt
fi

echo "Ensuring frontend dependencies..."
if [[ ! -d "frontend/node_modules" ]]; then
  npm --prefix frontend install
fi

echo "Starting backend on http://localhost:8000 ..."
(
  cd backend
  python3 -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
) &
BACKEND_PID=$!

echo "Starting frontend on http://localhost:5173 ..."
(
  cd frontend
  npm run dev -- --host 0.0.0.0 --port 5173
) &
FRONTEND_PID=$!

echo ""
echo "DressMeAI running:"
echo " - Frontend: http://localhost:5173"
echo " - Backend:  http://localhost:8000"
echo "Press Ctrl+C to stop all."
echo ""

wait "${BACKEND_PID}" "${FRONTEND_PID}"
