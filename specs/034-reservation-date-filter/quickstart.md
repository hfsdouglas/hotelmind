# Quickstart: validating the reservation period filter

## Prerequisites

`pnpm install` at the repo root. E2E first run: `pnpm --filter web exec playwright install chromium`.

## Automated checks (run only the touched specs)

```bash
# API (period filter + isolation)
pnpm --filter api exec vitest run src/core/usecases/reservas/listar_reservas_use_case.spec.ts src/routes/reservas/reservas_routes.spec.ts

# ui pattern
pnpm --filter @hotelmind/ui exec vitest run src/patterns/search_bar src/tests/a11y.spec.tsx

# web unit/integration
pnpm --filter web exec vitest run src/lib/periodo_check_in.spec.ts src/hooks/use_filtro_periodo_check_in.spec.tsx src/components/reservas/filtro_periodo_check_in.spec.tsx src/pages/app/reservas/index.spec.tsx src/pages/app/reservas/index.suspense.spec.tsx src/pages/app/reservas/reservas_pages.spec.tsx

# web E2E (mocked API)
pnpm --filter web exec playwright test src/tests/reservas/reservas_filtro_periodo.e2e.ts src/tests/reservas/reservas.e2e.ts src/tests/reservas/calendario_status_cores.e2e.ts

pnpm biome check --write .
```

## Manual check

1. `pnpm --filter web dev` (with API or `VITE_E2E_MOCKS=true`), log in, open `/reservas`.
2. Fields show 01/MM/YYYY and last day of the current month between the search input and "Pesquisar"; only reservations with check-in in this month are listed.
3. Pick 01/12 → 31/12: list updates without clicking "Pesquisar"; URL has `check_in_de`/`check_in_ate`; page resets to 1.
4. Set start after end: end jumps to the same day.
5. Clear both fields: all reservations listed; reload keeps fields empty.
6. Click "Reservas" in the sidebar: current month returns.

Expected results and rules: [contracts/url_state.md](./contracts/url_state.md).
