# Quickstart: Hotel Theme on the Public FNRH Page

## Automated validation

```bash
pnpm --filter api test -- fnrh_use_cases reservas_publicas_routes
pnpm --filter web test -- tema_publico use_tema_publico marca_hotel_fnrh_publica fnrh_publica_page
pnpm --filter web test:e2e -- fnrh_publica_tema
pnpm biome check --write .
```

(Use the actual script names from each package's `package.json`.)

## Manual validation

1. Log into `web` as a manager of hotel A; in Settings > Hotel > Visual identity, upload a main logo and set primary `#7c3aed`, background `#fdf4ff`; save.
2. Open a hotel A reservation, copy the FNRH link, open it in a private window: logo in header, purple buttons/badge/focus, lilac background; open the document-type select: dropdown uses the palette (US1).
3. Toggle the app to dark mode before opening the link: palette still wins (US1-4). Navigate away (e.g. `/login`): default theme back (US1-5).
4. Open the link of a hotel without a theme: page identical to current one (US2-1). Remove the logo of hotel A and reload: icon + name, colors kept (US2-2).
5. `curl http://localhost:3000/reservas/publico/<token>` for hotels A and B: each `tema` has only the 8 whitelisted fields and its own values (US3). Invalid token → 404 without `tema`.

See [contracts/fnrh_publica_tema.md](./contracts/fnrh_publica_tema.md) and [data-model.md](./data-model.md).
