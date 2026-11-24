# Quickstart: Hotel Theme on the Public Quote Page

## Targeted tests (run only these; never the whole suite or watch mode)

API (`packages/api`):

```bash
pnpm --filter api exec vitest run src/core/usecases/orcamentos/orcamentos_gestao_use_cases.spec.ts
pnpm --filter api exec vitest run src/routes/orcamentos/orcamentos_routes.spec.ts
```

Web (`packages/web`):

```bash
pnpm --filter web exec vitest run src/lib/tema_publico.spec.ts
pnpm --filter web exec vitest run src/components/orcamentos/marca_hotel_orcamento.spec.tsx
pnpm --filter web exec vitest run src/pages/public/orcamento/orcamento_publico_page.spec.tsx
pnpm --filter web exec playwright test src/tests/orcamentos/orcamento_publico.e2e.ts
```

Lint/format: `pnpm exec biome check --write <changed files>`.

## Manual validation

1. Start API and web (`VITE_API_URL=http://localhost:3000`).
2. Log in as hotel A staff, open Configurações > Hotel > Identidade Visual, upload a logo and set primary `#7c3aed`, background `#fff7ed`; save.
3. Create a quote, copy its public link, open it in a private window.
   - Expected: page background `#fff7ed`, "Reservar Agora" button `#7c3aed` with readable label, logo in header and footer.
4. Remove the logo and save. Reload the link → hotel icon in header/footer, colors kept.
5. Open a quote of a hotel that never saved a theme → page identical to the current default (blue primary `#00468c`, hotel icon).
6. Toggle the app to dark mode in the authenticated area, then reload the themed link → hotel palette still applied.
7. Open `/orcamento/token-inexistente` → "Proposta não encontrada" in the default appearance.

## Expected API responses

See `contracts/get_orcamento_publico.md`.
