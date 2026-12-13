# Invoicy API Package

Invoicing back-end of HotelMind. Shared back-end rules (architecture,
structure, Fastify, database, pagination, schemas, verification):
`.claude/rules/back-end.md`.

## Overview

Initial skeleton: only `GET /health`. No domains, models or consumers yet.

## Fiscal documentation (NF-e / NFC-e)

Before any NF-e or NFC-e task (XML layout, validation rules, rejections, taxes,
events, web services, contingency, DANFE, QR Code), read the index
`docs/nfe-nfce/indice-nfe-nfce.md` and open only the PDF pages it points to.

## Package-specific

- **Port**: `PORT` env var, `3002` in `.env.example` (`web_api` uses `3000`,
  `admin_api` `3001`).
- **Database**: its own PostgreSQL: database `invoicy` on host port `5434`
  (`docker-compose.yml`), with its own schema and migrations in `src/prisma/`.
  Prisma Studio uses port `5557`.
- **Prisma client**: generated into `node_modules/invoicy-prisma-client` (run
  `pnpm db:generate` after installing). Import `invoicy-prisma-client`, never
  from `@prisma/client`.
- **Auth**: JWT is registered for the hotel `token` cookie, but no route is
  protected yet.
- **Broker**: `broker/broker.ts` is not imported yet; the first consumer adds
  `broker/subscriber.ts` and imports it from `server.ts`.
- **Shared code** is duplicated from the other APIs on purpose.
