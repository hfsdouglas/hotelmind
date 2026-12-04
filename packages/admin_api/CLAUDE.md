# Admin API Package

Back-end for platform administration in HotelMind. Shared back-end rules
(architecture, structure, Fastify, database, pagination, schemas,
verification): `.claude/rules/back-end.md`.

## Status

Initial scaffold: `src/server.ts` is empty and there are no routes yet. The
`admin` front-end still talks to the `/admin/*` endpoints in `web_api`.

## Package-specific

- **Port**: `PORT` env var, `3001` by default in `.env.example` (`web_api` uses
  `3000`).
- **Database**: its own PostgreSQL, separate from `web_api`: database
  `hotelmind_admin` on host port `5433` (`docker-compose.yml`), with its own
  schema and migrations in `src/prisma/`. Prisma Studio uses port `5556`.
- **Prisma client**: generated into `generated/prisma` (git-ignored). Import it
  from there, never from `@prisma/client`, which holds the `web_api` client.
- **Multi-tenancy**: platform scope spans hotels, but hotel business data stays
  scoped by `hotel_id`. Cross-hotel leakage is a critical bug.
