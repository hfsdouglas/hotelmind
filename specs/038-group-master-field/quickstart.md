# Quickstart: validate the "Master" field on groups

## Prerequisites

- `pnpm install`; PostgreSQL running with the api `.env`.
- Apply migrations: `pnpm --filter api exec prisma migrate dev` (creates `grupos.master`, existing rows = `'N'`).

## Automated checks (run only these specs)

```bash
# api
pnpm --filter api exec vitest run src/core/entities/grupo.spec.ts src/core/usecases/groups src/routes/groups/groups_routes.spec.ts
# web
pnpm --filter web exec vitest run src/components/grupos/grupo_master_field.spec.tsx src/pages/app/grupos
pnpm --filter web exec playwright test src/tests/grupos/grupos_master.e2e.ts
# lint/format
pnpm exec biome check --write packages/.contracts packages/api/src packages/web/src
```

Expected: all green; route spec covers default `'N'`, explicit `'S'`, invalid value 400, partial update preserving value, and cross-hotel 404.

## Manual check

1. `pnpm --filter api dev` and `pnpm --filter web dev`; log in as a hotel user.
2. Grupos → Novo grupo: "Master" shows "Sim"/"Não" with "Não" selected. Choose "Sim", save.
3. Open the new group: "Sim" selected. Switch to "Não", save, reopen: "Não".
4. Open a group created before the migration: "Não" selected.

See [contracts/grupos_api.md](./contracts/grupos_api.md) and [data-model.md](./data-model.md) for shapes.
