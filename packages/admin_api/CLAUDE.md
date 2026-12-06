# Admin API Package

Back-end for platform administration in HotelMind. Shared back-end rules
(architecture, structure, Fastify, database, pagination, schemas,
verification): `.claude/rules/back-end.md`.

## Overview

Single back-end of the `admin` front-end (platform operators). Domains
(`src/routes/`): `auth` (admin login), `users` (admin system users), `hotels`
(hotel management, hotel routes and users), `routes` (navigation/permission
catalog), `suporte` (support access), `cnpjs` and `ceps`. Routes have no `/admin`
prefix (`/hoteis`, `/usuarios`).

## Package-specific

- **Auth**: `admin_token` cookie, `app.authenticateAdmin`.
- **Support access**: signs the hotel `token` cookie consumed by `web_api`, so
  both services need the same `JWT_SECRET` and a shared cookie domain.
- **Users**: `users.senha` is nullable (the admin form sends none; e-mail
  invitation is planned) and a user without password cannot sign in. `users`
  holds the admin system's own users (platform operators),
  not hotel users. `hoteis` also exists in `web_api`, with
  different columns; no sync exists yet, so hotel ids must match.
- **Routes**: `rotas` and `rotas_hoteis` live only here. `web` reads them from
  `GET /hotel/rotas` with the hotel `token` cookie (`app.authenticateHotel`);
  the hotel id comes only from the token. `web_api` stores route ids in
  `grupos_rotas`, so never change the id of an existing route.
- **Mocked hotel users**: support access and `/hoteis/:id/usuarios` use
  `MockHotelUserRepository` until hotel users can be read from `web_api`.
- **Shared code** is duplicated from `web_api` on purpose (no common back-end
  package).
- **Port**: `PORT` env var, `3001` by default in `.env.example` (`web_api` uses
  `3000`).
- **Database**: its own PostgreSQL, separate from `web_api`: database
  `hotelmind_admin` on host port `5433` (`docker-compose.yml`), with its own
  schema and migrations in `src/prisma/`. Prisma Studio uses port `5556`.
- **Prisma client**: generated into `node_modules/admin-prisma-client` (rerun
  `pnpm db:generate` after reinstalling). Import `admin-prisma-client`, never from `@prisma/client`, which holds the `web_api` client.
- **Multi-tenancy**: platform scope spans hotels, but hotel business data stays
  scoped by `hotel_id`. Cross-hotel leakage is a critical bug.
