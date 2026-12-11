#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_URL="https://github.com/James-wiz/CadenceApp.git"
DEFAULT_BRANCH="main"
RESTART=0
NO_UPDATE=0
UPDATED="${CADENCE_UPDATED:-0}"
PORT="8765"

for arg in ${@+"$@"}; do
  case "$arg" in
    --restart|-r)
      RESTART=1
      ;;
    --no-update|--skip-update)
      NO_UPDATE=1
      ;;
    --help|-h)
      echo "Usage: bash start.sh [PORT] [--restart|-r] [--no-update]"
      echo "  PORT            Port to run on (default: 8765)"
      echo "  --restart, -r   Restart an already-running Cadence server"
      echo "  --no-update     Skip pulling the latest updates from GitHub"
      exit 0
      ;;
    -*)
      echo "Unknown option: ${arg}" >&2
      echo "Usage: bash start.sh [PORT] [--restart|-r] [--no-update]" >&2
      exit 1
      ;;
    *)
      PORT="$arg"
      ;;
  esac
done

update_from_github() {
  if ! command -v git >/dev/null 2>&1; then
    return 0
  fi
  if ! git -C "$DIR" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    return 0
  fi

  local branch
  branch="$(git -C "$DIR" symbolic-ref --short HEAD 2>/dev/null || true)"
  if [[ "$branch" != "$DEFAULT_BRANCH" ]]; then
    echo "Skipping auto-update (currently on '${branch:-detached HEAD}', not '${DEFAULT_BRANCH}')."
    return 0
  fi

  if ! git -C "$DIR" diff --quiet || ! git -C "$DIR" diff --cached --quiet; then
    echo "Skipping auto-update (uncommitted local changes detected)."
    return 0
  fi

  local remote="$REPO_URL"
  if git -C "$DIR" remote get-url origin >/dev/null 2>&1; then
    remote="origin"
  fi

  local before_sha after_sha pull_err
  before_sha="$(git -C "$DIR" rev-parse --short HEAD 2>/dev/null || true)"

  echo "Checking for latest Cadence updates from GitHub..."
  if pull_err="$(
    GIT_TERMINAL_PROMPT=0 \
    GIT_SSH_COMMAND="${GIT_SSH_COMMAND:-ssh -o BatchMode=yes -o ConnectTimeout=5}" \
    git -C "$DIR" \
      -c http.lowSpeedLimit=1000 \
      -c http.lowSpeedTime=5 \
      pull --ff-only --quiet "$remote" "$DEFAULT_BRANCH" 2>&1
  )"; then
    after_sha="$(git -C "$DIR" rev-parse --short HEAD 2>/dev/null || true)"
    if [[ -n "$before_sha" && -n "$after_sha" && "$before_sha" != "$after_sha" ]]; then
      UPDATED=1
      echo "Updated Cadence (${before_sha} -> ${after_sha}):"
      git -C "$DIR" log --format="  - %s" "${before_sha}..${after_sha}" || true
      if ! git -C "$DIR" diff --quiet "$before_sha" "$after_sha" -- start.sh 2>/dev/null; then
        echo "start.sh was updated; reloading..."
        if [[ $# -gt 0 ]]; then
          CADENCE_UPDATED=1 exec bash "${DIR}/start.sh" --no-update "$@"
        else
          CADENCE_UPDATED=1 exec bash "${DIR}/start.sh" --no-update
        fi
      fi
    else
      echo "Cadence is already up to date (${after_sha:-unknown})."
    fi
  else
    echo "Warning: Could not pull latest updates from GitHub (offline, auth required, or branch diverged). Continuing with local copy."
    if [[ -n "$pull_err" ]]; then
      echo "  git: $(printf '%s\n' "$pull_err" | head -n 1)"
    fi
  fi
}

if [[ "$NO_UPDATE" -eq 0 ]]; then
  if [[ $# -gt 0 ]]; then
    update_from_github "$@"
  else
    update_from_github
  fi
fi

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
      if [[ "$UPDATED" -eq 1 ]]; then
        echo "Cadence is already running at ${URL} and has been updated to the latest version."
        echo "Opening in your browser — refresh the tab (Cmd+R / Ctrl+R) if it was already open."
      else
        echo "Cadence is already running at ${URL}."
        echo "Opening in your browser (just refresh to pick up any file updates, or run 'bash start.sh --restart')."
      fi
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
