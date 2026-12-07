#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RESTART=0
PORT="8765"

for arg in "$@"; do
  if [[ "$arg" == "--restart" || "$arg" == "-r" ]]; then
    RESTART=1
  else
    PORT="$arg"
  fi
done

URL="http://localhost:${PORT}"

# Check if something is already listening on PORT
EXISTING_PID=""
if command -v lsof >/dev/null 2>&1; then
  EXISTING_PID="$(lsof -tiTCP:"${PORT}" -sTCP:LISTEN 2>/dev/null | head -n 1 || true)"
fi

if [[ -n "$EXISTING_PID" ]]; then
  if [[ "$RESTART" -eq 1 ]]; then
    CMD_LINE="$(ps -p "$EXISTING_PID" -o command= 2>/dev/null || true)"
    if [[ "$CMD_LINE" == *"http.server"* ]]; then
      echo "Stopping existing Cadence server (PID ${EXISTING_PID}) on port ${PORT}..."
      kill "$EXISTING_PID" 2>/dev/null || true
      sleep 0.5
    else
      echo "Port ${PORT} is in use by a different process (PID ${EXISTING_PID}: ${CMD_LINE})."
      echo "Run 'bash start.sh 8766' to start on another port."
      exit 1
    fi
  else
    if command -v curl >/dev/null 2>&1 && curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/" 2>/dev/null | grep -q "Cadence"; then
      echo "Cadence is already running at ${URL}."
      echo "Opening in your browser (just refresh to pick up any file updates, or run 'bash start.sh --restart')."
      if command -v open >/dev/null 2>&1; then
        open "$URL"
      fi
      exit 0
    else
      CMD_LINE="$(ps -p "$EXISTING_PID" -o command= 2>/dev/null || true)"
      echo "Port ${PORT} is already in use by PID ${EXISTING_PID} (${CMD_LINE:-unknown process})."
      echo "Tip: Run 'bash start.sh --restart' if it's an older Cadence server, or 'bash start.sh 8766' to pick a new port."
      exit 1
    fi
  fi
fi

echo "Starting Cadence at ${URL}"
echo "Tip: Running on localhost enables one-click Local JSON File Auto-Sync in Chrome/Edge."
echo "Press Ctrl+C to stop."

if command -v open >/dev/null 2>&1; then
  (sleep 1 && open "$URL") &
fi

cd "$DIR"
python3 -m http.server "$PORT" --bind 127.0.0.1
