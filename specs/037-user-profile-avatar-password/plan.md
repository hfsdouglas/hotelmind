# Implementation Plan: Meu perfil (foto e senha) a partir do avatar do menu lateral

**Branch**: `037-user-profile-avatar-password` | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/037-user-profile-avatar-password/spec.md`

## Summary

Hotel staff reach a new "Meu perfil" page (`/perfil`, web) by clicking the sidebar
avatar, which gains a hover/focus affordance (pointer, inner dim, pencil icon). The
page edits the user's own photo (PNG/JPEG/WEBP <= 1 MiB, stored as a base64 data
URL in the new `users.avatar` column, same strategy as hotel logos) and password
(current + new + confirmation). The API adds a self-service `perfil_routes`
(`GET /perfil`, `PUT /perfil`) whose identity comes only from the JWT, with a
single atomic `UpdatePerfilUseCase`. The sidebar avatar reads the photo from the
`['perfil']` TanStack query; login/session payloads stay unchanged.

## Technical Context

**Language/Version**: TypeScript (strict), Node (tsx) for api, React 18 for web

**Primary Dependencies**: api: Fastify, fastify-type-provider-zod, Zod, Prisma (`@prisma/adapter-pg`), bcryptjs (via existing `BcryptPasswordHasher` and repo hashing). web: React Router, TanStack Query, Axios, React Hook Form + Zod, Sonner, Lucide (`Pencil`), `@hotelmind/ui` (`Avatar`, `AvatarImage`, `AvatarFallback`, `Button`, `Input`, `Form`, `SaveButton`, `Label`)

**Storage**: PostgreSQL; new nullable `users.avatar TEXT`

**Testing**: api Vitest (entity, use case with in-memory repo + fake hasher, routes with `app.inject()`); web Vitest + RTL + MSW (hooks, components, page), Playwright E2E with MSW in browser

**Target Platform**: Linux server (api), modern browsers (web)

**Project Type**: pnpm monorepo, web service + SPA

**Performance Goals**: `GET /perfil` single indexed lookup by PK; login and user listing payloads unchanged (no avatar)

**Constraints**: avatar <= 1,048,576 decoded bytes; `PUT /perfil` route `bodyLimit` 2 MiB; wrong current password must not return 401 (web interceptor would log out); tenancy via JWT only; no change to `packages/ui` (uncommitted work in `avatar.tsx`) or `packages/admin`

**Scale/Scope**: 1 migration, 1 contract file, 1 use case, 2 routes, 1 page, 4 web components/hooks, 2 E2E specs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Contract-First | PASS | `packages/.contracts/src/perfil.ts` (`Perfil`, `UpdatePerfilPayload`) first; api Zod schema and web service/schema derive from it. |
| II. Clean Architecture | PASS | Route thin (Zod + use case + error mapping); `UpdatePerfilUseCase` / `GetPerfilUseCase` depend on `IUserRepository` + `IPasswordHasher` interfaces; data URL checks in a domain service with no I/O. |
| III. SOLID | PASS | Reuses `IUserRepository.update`/`findById` (extended with one optional field); no new hasher method. |
| IV. Explicit over Implicit | PASS | Limits as named constants (`AVATAR_MAX_BYTES`, `PERFIL_BODY_LIMIT_BYTES`); support flag passed explicitly to the use case; explicit error classes. |
| V. Low Coupling | PASS | web talks to api only over HTTP; sidebar and page share a query hook. |
| VI. Clean Code | PASS | snake_case files; pt-BR field names. |
| VII. Testability | PASS | In-memory repo + fake hasher; MSW for web. |
| Multi-tenancy | PASS | `findById(userId, hotelId)` from JWT; no id in path/body (strict schema); cross-hotel route spec. |
| TDD | PASS | tasks.md orders failing specs before production code. |
| 409 on delete | N/A | No delete operation (avatar removal is a field update). |

Post-design re-check: PASS. One duplication accepted: `AVATAR_MAX_BYTES` and allowed MIME list exist in api and web because `.contracts` forbids runtime values (documented in research R2).

## Project Structure

### Documentation (this feature)

```text
specs/037-user-profile-avatar-password/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── perfil_contracts.md
│   └── perfil_api.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/.contracts/src/
├── perfil.ts                                   # NEW Perfil, UpdatePerfilPayload
└── index.ts                                    # MODIFY export

packages/api/src/
├── prisma/schema.prisma                        # MODIFY User.avatar
├── prisma/migrations/20261124120000_add_avatar_to_users/migration.sql  # NEW
├── core/entities/user.ts (+ user.spec.ts)      # MODIFY avatar prop
├── core/errors/perfil_errors.ts                # NEW SenhaAtualIncorretaError, NovaSenhaIgualAtualError, AvatarInvalidoError, AlteracaoSenhaEmSuporteError
├── core/services/avatar_data_url_service.ts    # NEW AVATAR_MAX_BYTES, mime list, validate
├── core/repositories/users/user.repository.ts  # MODIFY UpdateUserData.avatar
├── core/repositories/users/implementation/postgres_user_repository.ts  # MODIFY map/update/list omit
├── core/repositories/users/in-memory/in_memory_user_repository.ts      # MODIFY avatar
├── core/usecases/perfil/get_perfil_use_case.ts (+ .spec.ts)            # NEW
├── core/usecases/perfil/update_perfil_use_case.ts (+ .spec.ts)         # NEW
├── schemas/perfil/perfil_schema.ts             # NEW body/response schemas
├── routes/perfil/perfil_routes.ts (+ perfil_routes.spec.ts)            # NEW
└── plugins/fastify_routes.ts                   # MODIFY register perfil_routes

packages/web/src/
├── api/perfil.service.ts                       # NEW
├── lib/foto_perfil.ts (+ .spec.ts)             # NEW validate File, read as data URL, constants
├── hooks/use_perfil.ts (+ use_perfil.spec.tsx) # NEW usePerfil query, useAtualizarPerfil mutation
├── schemas/perfil/perfil_schema.ts             # NEW RHF form schema
├── mocks/perfil/perfil_handlers.ts             # NEW
├── mocks/handlers.ts                           # MODIFY register
├── components/layout/sidebar_avatar_link.tsx (+ .spec.tsx)  # NEW hover/link avatar
├── components/layout/sidebar.tsx (+ sidebar.spec.tsx)       # MODIFY use SidebarAvatarLink
├── components/perfil/secao_foto_perfil.tsx (+ .spec.tsx)    # NEW
├── components/perfil/secao_alterar_senha.tsx (+ .spec.tsx)  # NEW
├── components/perfil/perfil_form.tsx (+ .spec.tsx)          # NEW CrudFormLayout form
├── pages/app/perfil/index.tsx (+ perfil_page.spec.tsx)      # NEW
├── routes.tsx                                  # MODIFY /perfil
└── tests/
    ├── perfil/meu_perfil.e2e.ts                # NEW (US2, US3)
    └── navegacao/sidebar_avatar.e2e.ts         # MODIFY (US1 hover/click; fix sibling locator)
```

**Structure Decision**: Existing monorepo layout. API follows Clean Architecture
folders under `packages/api/src`; web components in `src/components/perfil/` and
`src/components/layout/`, page entrypoint only in `src/pages/app/perfil/`. No
changes to `packages/ui` or `packages/admin`.

## Complexity Tracking

No constitution violations.
