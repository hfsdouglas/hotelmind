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
5. With 01/12–10/12, set "Check-in até" to 15/01/2027: "Check-in de" moves to 16/12/2026 (30-day cap). Set "Check-in de" more than 30 days before the end: the end moves to start + 30.
6. Clear a field and tab out: URL and list unchanged, the field shows the current value again. Clearing both never writes an empty param.
7. Open `/reservas?check_in_de=2026-01-01&check_in_ate=2026-12-31`: current month is used. Open `/reservas?check_in_de=2026-12-01`: end resolves to 31/12/2026.
8. Click "Reservas" in the sidebar: current month returns.

Expected results and rules: [contracts/url_state.md](./contracts/url_state.md).
