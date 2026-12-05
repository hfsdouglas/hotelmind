# Web API Package

Fastify HTTP server for HotelMind. Shared back-end rules (architecture,
structure, Fastify, database, pagination, schemas, verification):
`.claude/rules/back-end.md`.

## Overview

**HotelMind API** is the backend of the `web` front-end (hotel staff); platform
administration lives in `packages/admin_api`. It exposes REST endpoints with
cookie/JWT authentication and Swagger docs, persists to PostgreSQL through
Prisma, and keeps each hotel's data isolated. Domains (`src/routes/`):

- **Auth and access**: `auth` (hotel login, including support sessions issued
  by `admin_api`), `users`, `groups` (including the route ids each group grants).
- **Hotel**: `hotels` (per-hotel configuration).
- **Reservations**: `reservas` (including public FNRH forms), `orcamentos`
  (quotes, with public view), `leads`.
- **Inventory and pricing**: `quartos`, `categorias_quartos`,
  `regimes_alimentacao`, `tarifarios`.
- **Commercial**: `comercial` (business partners).

Port comes from the `PORT` env var (`web` defaults to `http://localhost:3000`).

## Package-specific

- **Routes (navigation)**: the catalog and each hotel's routes belong to
  `admin_api`. Here only `grupos_rotas.rota_id` is stored (admin ids, no local
  table or foreign key); login returns `rota_ids` and `web` resolves them.

- **Multi-tenancy (`hotel_id`)**: every business table/model has a `hotel_id`
  column. `hotel_id` is **never** accepted from the body or query string; it
  comes only from the JWT (`request.user.hotelId`). Every query that reads,
  creates, updates or deletes business records filters or sets `hotel_id`.
  Cross-hotel leakage is a critical bug.

- **`grupos_ids` pattern**: the `User` model stores access group IDs as a
  comma-separated string in `grupos_ids` (`String? @db.Text`), with no pivot
  table. Membership queries must match all four positions:
  `grupos_ids = id OR grupos_ids LIKE '<id>,%' OR grupos_ids LIKE '%,<id>' OR grupos_ids LIKE '%,<id>,%'`.
