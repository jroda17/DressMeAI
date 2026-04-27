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

# Prefer explicit override, then Homebrew/pyenv-style names, then python3.
pick_python() {
  local c candidates=()
  if [[ -n "${DRESSMEAI_PYTHON:-}" ]]; then
    candidates+=("${DRESSMEAI_PYTHON}")
  fi
  if [[ -n "${PYTHON:-}" ]]; then
    candidates+=("${PYTHON}")
  fi
  candidates+=(python3.13 python3.12 python3.11 python3.10 python3)
  for c in "${candidates[@]}"; do
    [[ -z "$c" ]] && continue
    if command -v "$c" >/dev/null 2>&1 && "$c" -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 10) else 1)" >/dev/null 2>&1; then
      echo "$c"
      return 0
    fi
  done
  return 1
}

if ! command -v ollama >/dev/null 2>&1; then
  echo "Error: 'ollama' no esta instalado o no esta en PATH."
  exit 1
fi

if ! PYTHON_CMD="$(pick_python)"; then
  echo "Error: se requiere Python 3.10+ para el backend."
  echo "Version de 'python3': $(python3 --version 2>/dev/null || echo 'desconocida')"
  echo "Tip (macOS): brew install python@3.12 && export PATH=\"/opt/homebrew/opt/python@3.12/libexec/bin:\$PATH\""
  echo "O bien: export DRESSMEAI_PYTHON=/ruta/a/python3.12"
  exit 1
fi
export PYTHON_CMD

VENV_DIR="${ROOT_DIR}/backend/.venv"
VENV_PY="${VENV_DIR}/bin/python"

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

echo "Base Python (para venv): ${PYTHON_CMD} ($("${PYTHON_CMD}" --version 2>&1))"
if [[ ! -x "${VENV_PY}" ]]; then
  echo "Creando entorno virtual en backend/.venv ..."
  "${PYTHON_CMD}" -m venv "${VENV_DIR}"
fi

echo "Ensuring backend Python dependencies (venv)..."
if ! "${VENV_PY}" -c "import fastapi,uvicorn,sqlalchemy,httpx,pydantic" >/dev/null 2>&1; then
  "${VENV_PY}" -m pip install -r "${ROOT_DIR}/backend/requirements.txt"
fi

echo "Ensuring frontend dependencies..."
if [[ ! -d "frontend/node_modules" ]]; then
  npm --prefix frontend install
fi

echo "Starting backend on http://localhost:8000 ..."
(
  cd backend
  "${VENV_PY}" -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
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
