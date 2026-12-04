#!/usr/bin/env bash
# Starts the HotelMind dev environment (run from WSL):
#   1. API    -> docker compose (db) + pnpm dev   (packages/web_api)
#   2. Studio -> pnpm db:studio                   (packages/web_api)
#   3. Web    -> pnpm --filter web dev            (repo root)
#
# Usage:
#   ./scripts/dev-start.sh      # db + servers, each in its own tab
#   ./scripts/dev-start.sh db   # only starts the database (used by .vscode/tasks.json)
#
# Inside the VS Code terminal, the servers run via the "dev" task
# (.vscode/tasks.json), since a script cannot open VS Code terminal tabs.
# Elsewhere, they open in new Windows Terminal tabs.

# Re-run with bash when invoked as `sh scripts/dev-start.sh` (dash lacks [[ ]] and BASH_SOURCE).
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_DIR="$ROOT_DIR/packages/web_api"
DISTRO="${WSL_DISTRO_NAME:-Debian}"

start_db() {
  echo "▶ Subindo o banco (docker compose) em packages/web_api..."
  docker compose --project-directory "$API_DIR" up -d

  echo "⏳ Aguardando o Postgres ficar pronto..."
  for _ in $(seq 1 30); do
    if docker compose --project-directory "$API_DIR" exec -T db pg_isready -q -h localhost -U postgres>/dev/null 2>&1; then
      echo "✔ Postgres pronto."
      return 0
    fi
    sleep 1
  done
  echo "⚠ Postgres não respondeu em 30s, seguindo mesmo assim." >&2
}

# Opens a new tab in the current Windows Terminal window running $3 in $2.
# The shell stays open after the command exits (Ctrl+C), so you can rerun it.
# `\;` is escaped because wt.exe uses `;` to separate its own subcommands.
open_wt_tab() {
  local title="$1" dir="$2" cmd="$3"
  wt.exe -w 0 new-tab --title "$title" \
    wsl.exe -d "$DISTRO" --cd "$dir" -- bash -ic "$cmd \; exec bash"
}

if [[ "${1:-}" == "db" ]]; then
  start_db
  exit 0
fi

if [[ "${TERM_PROGRAM:-}" == "vscode" ]]; then
  echo "Você está no terminal do VS Code: rode a task \"dev\""
  echo "  Ctrl+Shift+P → Tasks: Run Task → dev"
  echo "Ela sobe o banco e abre API, Studio e Web em abas do terminal."
  exit 0
fi

if ! command -v wt.exe >/dev/null 2>&1; then
  echo "wt.exe (Windows Terminal) não encontrado no PATH." >&2
  exit 1
fi

start_db
open_wt_tab "API"    "$API_DIR"  "pnpm dev"
open_wt_tab "Studio" "$API_DIR"  "pnpm db:studio"
open_wt_tab "Web"    "$ROOT_DIR" "pnpm --filter web dev"

echo "✔ Abas abertas: API, Studio e Web."
