# Implementation Plan: Campo "Master" no cadastro de grupos

**Branch**: `038-group-master-field` | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/038-group-master-field/spec.md`

## Summary

Add a hotel-scoped `master` attribute (`'S' | 'N'`, default `'N'`) to the Grupo aggregate end to end: shared contract first, Prisma column + migration with backfill, entity, repository (interface, Postgres, in-memory), create/update/list/detail Zod schemas and route responses, then a reusable `GrupoMasterField` radio group ("Sim"/"Não") in `packages/web/src/components/grupos/` used by the "Novo grupo" and "Editar grupo" pages. The flag carries no behavior (spec A-3). Tests are written first for every layer, plus MSW handlers and a Playwright E2E.

## Technical Context

**Language/Version**: TypeScript 5 (Node 22 for api; React 19 for web)

**Primary Dependencies**: api: Fastify, fastify-type-provider-zod, Zod, Prisma (`@prisma/adapter-pg`). web: React, React Hook Form + `@hookform/resolvers/zod`, Zod, TanStack Query, Sonner, `@hotelmind/ui`.

**Storage**: PostgreSQL via Prisma; table `grupos` gains `master CHAR(1) NOT NULL DEFAULT 'N'`.

**Testing**: Vitest (api entity/use case/route specs with in-memory repo and `app.inject`), Vitest + RTL + MSW (web components/pages), Playwright with `VITE_E2E_MOCKS=true` (E2E).

**Target Platform**: Linux server (api), modern browsers (web).

**Project Type**: pnpm monorepo web service + SPA.

**Performance Goals**: No change; one extra CHAR(1) column.

**Constraints**: `hotel_id` only from JWT; contracts are types only; no new UI primitive (native radio pattern from `regimes_alimentacao/novo.tsx`); do not touch the uncommitted feature-037 files beyond the additive lines listed in tasks.

**Scale/Scope**: 3 packages, ~25 files, 3 user stories.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Applies | Compliance |
|---|---|---|
| I. Contract-First | Yes | `GrupoMaster` type + `Grupo.master` added in `packages/.contracts/src/grupos.ts` before api/web changes; api Zod schemas and web payloads derive from it. |
| II. Clean Architecture | Yes | Field flows through route schema → use case (pass-through) → repository interface → Prisma impl; entity stays framework-free. |
| III. SOLID | Yes | No new interface; `CreateGroupData`/`UpdateGroupData` extended with optional `master`. UI field extracted into a single-purpose component. |
| IV. Explicit over Implicit | Yes | Default `'N'` declared in schema, repository create and DB default (documented in data-model); no `as` casts added (web reset maps the contract type directly). |
| V. Low Coupling | Yes | Web consumes only HTTP + contracts. |
| VI. Clean Code | Yes | snake_case files; the `'S'/'N'` literals live only in Zod enums and the entity getter, mirroring `status`. |
| VII. Testability | Yes | Entity spec, use case specs with `InMemoryGroupRepository`, route specs via `app.inject` incl. cross-hotel case, component/page specs with MSW. |
| Multi-tenancy | Yes | No new endpoint; existing `hotel_id` filters cover the new column; route spec adds cross-hotel scenario for master read/update. |
| Deletion 409 rule | N/A | Delete behavior unchanged (FR-011). |

Result: PASS (pre-design and post-design). No Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/038-group-master-field/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── grupos_api.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/.contracts/src/
└── grupos.ts                                  # + GrupoMaster, Grupo.master

packages/api/src/
├── prisma/schema.prisma                       # model Grupo + master
├── prisma/migrations/20261124130000_add_master_to_grupos/migration.sql
├── core/entities/grupo.ts (+ grupo.spec.ts)   # master + is_master
├── core/repositories/groups/
│   ├── group.repository.ts                    # Create/UpdateGroupData.master
│   ├── implementation/postgres_group_repository.ts
│   └── in-memory/in_memory_group_repository.ts
├── core/usecases/groups/{create,update,get,list}_group_use_case.spec.ts
├── schemas/groups/{create_group_schema,update_group_schema,list_groups_schema}.ts
├── routes/groups/groups_routes.ts (+ groups_routes.spec.ts)   # group_schema + master
└── db/seeds/desenvolvimento/hotel_seed.ts     # Administrador → master 'S'

packages/web/src/
├── schemas/grupos/grupo_schema.ts             # master enum default 'N'
├── api/grupos.service.ts                      # payloads + master
├── components/grupos/
│   ├── grupo_master_field.tsx                 # NEW radio group Sim/Não
│   └── grupo_master_field.spec.tsx            # NEW
├── pages/app/grupos/novo.tsx (+ novo.spec.tsx)
├── pages/app/grupos/[id]/editar.tsx (+ ../editar.spec.tsx)
├── mocks/grupos/grupos_handlers.ts            # NEW (moves GET /grupos out of usuarios_handlers)
├── mocks/usuarios/usuarios_handlers.ts        # remove GET /grupos
├── mocks/handlers.ts                          # register grupos_handlers
└── tests/grupos/grupos_master.e2e.ts          # NEW
```

**Structure Decision**: Existing api clean-architecture layout and web `pages/` + `components/<domain>/` layout. The radio group becomes a domain component (`components/grupos/`) because front-end rules forbid form widgets inside `pages/` and both pages reuse it. The groups list page (`grupos/index.tsx`) is unchanged (spec A-4).

## Complexity Tracking

None.
