# Implementation Plan: Converter orçamento em reserva

**Branch**: `039-quote-to-reservation` | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/039-quote-to-reservation/spec.md`

## Summary

Hotel staff convert a `pendente`/`aprovado` quote into a reservation by choosing a free room of the quoted category. The API gets `POST /orcamentos/:id/converter`, backed by a new `ConverterOrcamentoEmReservaUseCase` that copies quote data and the quoted price into a new `a_confirmar` reservation, links it through a unique nullable `reservas.orcamento_id`, and marks the quote with the new terminal status `convertido`. Converted quotes cannot be edited or deleted (409). `aprovado` is no longer accepted by `PUT /orcamentos/:id` (400): in the web app it is the conversion trigger. The quote edit page converts when the status Select is changed to "Aprovado" and saved (PUT other fields with the current status, then open the conversion modal); the quotes list has no convert action and gains a status badge; edit and public pages recognize `convertido`. Contracts change first.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js (api), React 18 + Vite (web)

**Primary Dependencies**: Fastify, fastify-type-provider-zod, Zod, Prisma (`@prisma/adapter-pg`); React Router, TanStack Query, React Hook Form, Sonner, `@hotelmind/ui`

**Storage**: PostgreSQL via Prisma (one additive migration)

**Testing**: Vitest (entities, use cases with in-memory repositories, routes via `app.inject()`); Vitest + RTL + MSW (web components, hooks, pages); Playwright with `VITE_E2E_MOCKS=true` (E2E)

**Target Platform**: Linux server (api), modern browsers (web)

**Project Type**: pnpm monorepo web service + SPA

**Performance Goals**: Conversion completes in a single request; standard interactive latency (<1 s perceived)

**Constraints**: Strict `hotel_id` scoping from JWT; no repricing; at most one reservation per quote enforced in DB

**Scale/Scope**: 1 new endpoint, 3 changed endpoints, 1 migration, 1 new modal, 1 new badge, 2 new hooks

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Application | Status |
|---|---|---|
| I. Contract-First | `orcamentos.ts` / `reservas.ts` updated before api/web; Zod schemas derived from them | PASS |
| II. Clean Architecture | Route only parses + calls use case; use case depends on repository interfaces; Prisma `P2002` mapping stays in the repository implementation | PASS |
| III. SOLID | One use case per intent; `IOrcamentoRepository` gains one narrow method; `reserva_to_response` extracted for reuse (SRP) | PASS |
| IV. Explicit over Implicit | Clock injected (`obter_data_hoje`); explicit error classes; no `as T` outside boundaries | PASS |
| V. Low Coupling | Use case reuses `ConsultarDisponibilidadeUseCase` via injection; no cross-package runtime imports | PASS |
| VI. Clean Code | snake_case files; named constants for messages/status sets | PASS |
| VII. Testability | In-memory fakes for orcamentos, reservas, hospedes, quartos, regimes, parceiros; route tests via inject incl. cross-hotel case | PASS |
| Multi-tenancy | Every repo call takes `hotel_id` from JWT; isolation scenarios in route spec | PASS |
| 409 on delete with dependents | `DELETE /orcamentos/:id` on converted quote → 409 | PASS |
| pages/ vs components/ | Modal and badge in `src/components/orcamentos/`; pages only wire them | PASS |

Post-design re-check: PASS (no violations; Complexity Tracking empty).

## Project Structure

### Documentation (this feature)

```text
specs/039-quote-to-reservation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── shared_types.md
│   ├── api_endpoints.md
│   └── web_ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/.contracts/src/
├── orcamentos.ts                         # + convertido, OrcamentoStatusEditavel, OrcamentoReservaResumo, ConverterOrcamentoPayload
└── reservas.ts                           # + Reserva.orcamento_id

packages/api/src/
├── prisma/schema.prisma                  # Reserva.orcamento_id @unique, Orcamento.reserva
├── prisma/migrations/20261124130000_add_orcamento_id_to_reservas/migration.sql
├── core/entities/orcamento.ts (+ .spec.ts)   # reserva summary, pode_ser_convertido, esta_convertido
├── core/entities/reserva.ts                  # orcamento_id
├── core/errors/orcamento_errors.ts           # OrcamentoNaoConversivelError, OrcamentoConvertidoError
├── core/repositories/orcamentos/
│   ├── orcamento_repository.ts               # marcar_como_convertido, reserva summary
│   ├── implementation/postgres_orcamento_repository.ts
│   └── in-memory/in_memory_orcamento_repository.ts
├── core/repositories/reservas/
│   ├── reserva_repository.ts                 # CreateReservaData.orcamento_id
│   ├── implementation/postgres_reserva_repository.ts
│   └── in-memory/in_memory_reserva_repository.ts
├── core/services/observacoes_conversao_service.ts
├── core/usecases/orcamentos/
│   ├── converter_orcamento_em_reserva_use_case.ts (+ .spec.ts)
│   ├── editar_orcamento_use_case.ts          # 409 when convertido
│   ├── excluir_orcamento_use_case.ts         # 409 when convertido
│   └── orcamentos_gestao_use_cases.spec.ts   # + edit/delete converted cases
├── schemas/orcamentos/orcamentos_schema.ts   # converter body, status enums (update: pendente|cancelado|expirado), reserva summary, 409 schema
├── schemas/reservas/reservas_schema.ts       # reserva_response_schema.orcamento_id
├── routes/reservas/reserva_response.ts       # extracted reserva_to_response
├── routes/reservas/reservas_routes.ts        # import extracted serializer
└── routes/orcamentos/
    ├── orcamentos_routes.ts                  # POST /orcamentos/:id/converter, 409 on PUT/DELETE
    └── orcamentos_conversao_routes.spec.ts   # new route spec (incl. cross-hotel)

packages/web/src/
├── api/orcamentos.service.ts                 # converter()
├── hooks/use_converter_orcamento.ts (+ .spec.tsx)
├── hooks/use_quartos_disponiveis_orcamento.ts (+ .spec.tsx)
├── components/orcamentos/
│   ├── orcamento_status_badge.tsx (+ .spec.tsx)
│   └── modal_converter_orcamento.tsx (+ .spec.tsx)
├── pages/app/reservas/orcamentos/
│   ├── index.tsx                             # badge, action visibility (no convert action)
│   ├── orcamentos_conversao.spec.tsx         # new page spec (list)
│   ├── [id]/editar.tsx                       # "Aprovado" + save → PUT (current status) → ModalConverterOrcamento; redirect when convertido
│   └── [id]/editar_conversao.spec.tsx        # edit-page conversion spec
├── pages/public/orcamento/index.tsx (+ orcamento_publico_page.spec.tsx)
├── mocks/orcamentos/orcamentos_handlers.ts
├── mocks/reservas/reservas_handlers.ts
└── tests/orcamentos/converter_orcamento.e2e.ts
```

**Structure Decision**: Existing monorepo packages `.contracts`, `api`, `web`; no new package. `admin` untouched.

## Implementation Notes

- **Order in use case** (research R-3): quote (404) → eligibility (409) → past check-in (400) → room (400, category rule) → meal plan / partner (400) → conflict (409 + alternativas) → create reservation with `orcamento_id` → guest slots → status history (user from JWT) → `marcar_como_convertido`.
- **Concurrency**: unique `orcamento_id`; Postgres repo maps `P2002` on that field to `OrcamentoNaoConversivelError`; in-memory fake mirrors it.
- **Route 409 bodies**: not-eligible → `{ message }`; room conflict → `{ message, alternativas }`.
- **Serializer**: move `reserva_to_response` to `routes/reservas/reserva_response.ts`; include `orcamento_id`.
- **Web invalidation**: `['orcamentos']`, `['reservas']`.
- **Edit-page trigger** (change request 2026-11-24): `[id]/editar.tsx` keeps "Aprovado" in the status Select as the conversion trigger. On save with "Aprovado" (when the loaded status is not `aprovado`) the PUT sends the loaded status; a legacy `aprovado` quote saved unchanged omits `status`; on PUT success the page opens `ModalConverterOrcamento` instead of the success toast. A client-side guard blocks "Aprovado" on `cancelado`/`expirado` quotes (inline status error "Somente orçamentos pendentes podem ser aprovados.", no PUT, no modal, no converter call); the status Select ignores empty `onValueChange` values so unchanged saves keep the loaded status. Closing the modal invalidates `['orcamento', id]`; the refetched `convertido` quote triggers the existing redirect guard. The API update schema rejects `aprovado` (400); `POST /orcamentos/:id/converter` still accepts `pendente` and legacy `aprovado`.

## Complexity Tracking

No constitution violations.
