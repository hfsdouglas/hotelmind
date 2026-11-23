# Quickstart: Sidebar Menu Search

## Prerequisites

- `pnpm install` at the repo root.
- Playwright Chromium installed once: `pnpm --filter web exec playwright install chromium`.

## Automated validation (run only these)

```bash
cd packages/web
pnpm exec vitest run src/components/layout/sidebar_navigation.spec.ts \
  src/components/layout/sidebar_search.spec.tsx \
  src/components/layout/sidebar.spec.tsx
pnpm exec playwright test src/tests/navegacao/sidebar_busca.e2e.ts
cd ../.. && pnpm exec biome check packages/web/src/components/layout packages/web/src/mocks/auth packages/web/src/tests/navegacao
```

Expected: all green; Biome reports no issues.

## Manual validation

1. `pnpm --filter web dev` (with the API running) or with mocks: `cd packages/web && VITE_E2E_MOCKS=true pnpm exec vite`.
2. Log in, open the menu (button "Menu").
3. The field "Buscar no menu" sits between the user card and the items, in the menu palette.
4. Type `calend`: only "Reservas" expanded with "Calendário". Type `ORCAMENTO`: "Orçamentos". Type `xyz`: "Nenhum item encontrado".
5. Press Esc: full menu back. Search again and click a result: navigates, menu closes; reopen and the field is empty.
6. Toggle dark mode and check legibility; DevTools Network tab shows no request while typing.

See [contracts/sidebar_search_ui.md](./contracts/sidebar_search_ui.md) and [data-model.md](./data-model.md) for the asserted behavior.
