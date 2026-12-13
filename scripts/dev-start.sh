#!/usr/bin/env bash
# Starts the HotelMind dev environment (run from WSL):
#   1. API       -> pnpm dev                (packages/web_api)
#   2. Studio    -> pnpm db:studio          (packages/web_api)
#   3. Web       -> pnpm --filter web dev   (repo root)
#   4. Admin API -> pnpm dev                (packages/admin_api)
#   5. Admin     -> pnpm --filter admin dev (repo root)
#   6. Invoicy API -> pnpm dev              (packages/invoicy_api)
# The databases (docker compose, one per API) and the infra services (message
# broker; nginx only runs with the `prod` profile) are started first.
#
# Usage:
#   ./scripts/dev-start.sh      # containers + servers, each in its own tab
#   ./scripts/dev-start.sh db   # only starts the containers (used by .vscode/tasks.json)
#
# Inside the VS Code terminal, the servers run via the "dev" task
# (.vscode/tasks.json), since a script cannot open VS Code terminal tabs.
# Elsewhere, they open in new Windows Terminal tabs.

# Re-run with bash when invoked as `sh scripts/dev-start.sh` (dash lacks [[ ]] and BASH_SOURCE).
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_DIR="$ROOT_DIR/packages/web_api"
ADMIN_API_DIR="$ROOT_DIR/packages/admin_api"
INVOICY_API_DIR="$ROOT_DIR/packages/invoicy_api"
INFRA_DIR="$ROOT_DIR/packages/infra"
DISTRO="${WSL_DISTRO_NAME:-Debian}"

# Starts the "db" service of the compose project in $1 and waits for Postgres.
start_db() {
  local dir="$1" name="${1#"$ROOT_DIR"/}"
  echo "▶ Subindo o banco (docker compose) em $name..."
  docker compose --project-directory "$dir" up -d db

  echo "⏳ Aguardando o Postgres ficar pronto..."
  for _ in $(seq 1 30); do
    if docker compose --project-directory "$dir" exec -T db pg_isready -q -h localhost -U postgres>/dev/null 2>&1; then
      echo "✔ Postgres pronto ($name)."
      return 0
    fi
    sleep 1
  done
  echo "⚠ Postgres de $name não respondeu em 30s, seguindo mesmo assim." >&2
}

# Starts the infra services without a profile. They read packages/infra/.env.
start_infra() {
  echo "▶ Subindo a infra (docker compose) em packages/infra..."
  if [[ ! -f "$INFRA_DIR/.env" ]]; then
    echo "packages/infra/.env não existe. Crie a partir de .env.example." >&2
    exit 1
  fi
  docker compose --project-directory "$INFRA_DIR" up -d
}

start_containers() {
  start_infra
  start_db "$API_DIR"
  start_db "$ADMIN_API_DIR"
  start_db "$INVOICY_API_DIR"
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
  start_containers
  exit 0
fi

if [[ "${TERM_PROGRAM:-}" == "vscode" ]]; then
  echo "Você está no terminal do VS Code: rode a task \"dev\""
  echo "  Ctrl+Shift+P → Tasks: Run Task → dev"
  echo "Ela sobe os containers e abre API, Studio, Web, Admin API, Admin e Invoicy API em abas do terminal."
  exit 0
fi

if ! command -v wt.exe >/dev/null 2>&1; then
  echo "wt.exe (Windows Terminal) não encontrado no PATH." >&2
  exit 1
fi

start_containers
open_wt_tab "API"    "$API_DIR"  "pnpm dev"
open_wt_tab "Studio" "$API_DIR"  "pnpm db:studio"
open_wt_tab "Web"    "$ROOT_DIR" "pnpm --filter web dev"
open_wt_tab "Admin API" "$ADMIN_API_DIR" "pnpm dev"
open_wt_tab "Admin"     "$ROOT_DIR"      "pnpm --filter admin dev"
open_wt_tab "Invoicy API" "$INVOICY_API_DIR" "pnpm dev"

echo "✔ Abas abertas: API, Studio, Web, Admin API, Admin e Invoicy API."
