# Quickstart: 042

1. `pnpm --filter api test` and `pnpm --filter web test` (all specs green, written first).
2. Migrate: `pnpm --filter api prisma migrate dev` (path `packages/api/src/prisma`).
3. Manual: group with limit 10 -> common user quote with 25% -> modal -> master password -> saved; master user -> no modal.
4. E2E: `pnpm --filter web test:e2e` specs in `packages/web/src/tests/`.
5. `pnpm biome check`.
