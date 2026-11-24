# Implementation Plan: Hotel Theme on the Public Quote Page

**Branch**: `041-public-quote-hotel-theme` | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/041-public-quote-hotel-theme/spec.md`

## Summary

Expose the quote's own hotel theme (main logo + 7 HEX colors, or `null`) in the existing unauthenticated `GET /orcamentos/publico/:token` payload, and apply it on `/orcamento/:token` by setting scoped CSS custom properties on the page wrapper (so `@hotelmind/ui` primitives and token classes adapt) plus a logo component with icon fallback. Without a theme, every variable is absent and the page renders exactly as today.

## Technical Context

**Language/Version**: TypeScript (strict), Node (api), React 18 + Vite (web)

**Primary Dependencies**: Fastify + `fastify-type-provider-zod`, Zod, Prisma (api); React, TanStack Query, Tailwind + `@hotelmind/ui` preset (CSS-variable tokens via `color-mix`), Lucide, MSW, Playwright (web)

**Storage**: PostgreSQL via Prisma; existing `hoteis_temas` table, no migration

**Testing**: Vitest (api use cases with in-memory repos, routes via `app.inject`), Vitest + RTL + MSW (web), Playwright E2E with `VITE_E2E_MOCKS=true`

**Target Platform**: Mobile-first public web page; Linux server API

**Project Type**: pnpm monorepo web service + SPA (`packages/.contracts`, `packages/api`, `packages/web`)

**Performance Goals**: No extra request; payload grows by the logo data URI (already stored as text); page render unchanged

**Constraints**: Unauthenticated endpoint; tenancy via `orcamento.hotel_id` only; expose only 8 public theme fields; theme scoped to the page (no global CSS mutation)

**Scale/Scope**: 1 endpoint, 1 page, 1 new component, 1 new pure helper, 1 contract type

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Applies | Compliance |
|---|---|---|
| I. Contract-First | Yes | `HotelTemaPublico` (derived via `Pick` from `HotelTemaDTO`) and `OrcamentoPublicoVisualizacao.tema` are added to `packages/.contracts` first (T001-T002); API Zod schema mirrors it |
| II. Clean Architecture | Yes | Prisma include/mapping only in repository; projection in use case; route unchanged except schema; web: pure helper in `lib/`, component in `components/orcamentos/`, page composes |
| III. SOLID | Yes | No new repository method (ISP); existing `find_by_token_publico` enriched; helper and component single-purpose |
| IV. Explicit over Implicit | Yes | `tema` required + nullable; invalid colors explicitly fall back per variable with a WHY comment; no `as` except existing Prisma boundary |
| V. Low Coupling | Yes | No cross-package runtime imports; web consumes only contract types |
| VI. Clean Code | Yes | snake_case files; named constants for regex, contrast colors, fallback values |
| VII. Testability | Yes | Use case tested with `InMemoryOrcamentoRepository`; route via `inject`; helper pure; component with image-state hook |
| Multi-tenancy | Yes | Theme reached only through the quote's `hotel` relation; cross-hotel isolation case in use case and route specs |
| Front-end rules | Yes | No components under `pages/`; MSW only; primitives from `@hotelmind/ui` |

**Result**: PASS (pre-design and post-design). No Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/041-public-quote-hotel-theme/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── get_orcamento_publico.md
│   └── ui_public_quote_theme.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/.contracts/src/
├── hotel_configuracao.ts                 # + HotelTemaPublico
└── orcamentos.ts                         # OrcamentoPublicoVisualizacao.tema

packages/api/src/
├── core/entities/orcamento.ts            # OrcamentoProps.hotel.tema
├── core/repositories/orcamentos/implementation/postgres_orcamento_repository.ts  # include + map tema
├── core/usecases/orcamentos/
│   ├── buscar_orcamento_publico_use_case.ts           # tema projection
│   └── orcamentos_gestao_use_cases.spec.ts            # + tema cases
├── schemas/orcamentos/orcamentos_schema.ts            # hotel_tema_publico_schema
└── routes/orcamentos/orcamentos_routes.spec.ts        # + tema / isolation cases

packages/web/src/
├── lib/tema_publico.ts (+ .spec.ts)                   # CSS variables + contrast
├── components/orcamentos/marca_hotel_orcamento.tsx (+ .spec.tsx)
├── pages/public/orcamento/index.tsx                   # apply style + logo component
├── pages/public/orcamento/orcamento_publico_page.spec.tsx
├── mocks/orcamentos/orcamentos_handlers.ts            # tema fixtures
└── tests/orcamentos/orcamento_publico.e2e.ts          # themed + default E2E
```

**Structure Decision**: Existing monorepo packages; no new package, no `packages/ui` change (single consumer; can be promoted later if the FNRH public theme feature reuses `lib/tema_publico.ts`).

## Implementation Notes

- **Uncommitted 039 work** exists in most affected files (contracts, entity, repository, schema, handlers, page and page spec). Read each file before editing; edit additively; never revert or reformat unrelated hunks.
- **Parallel feature** `specs/040-fnrh-public-theme` defines an equivalent projection (`FnrhTemaPublico`). Prefer the shared `HotelTemaPublico` name; if 040 lands first with a shared type, reuse it instead of creating a duplicate.
- **Route spec seeding**: the in-memory `create` does not set `hotel`; theme cases push an `Orcamento` with `hotel.tema` directly into `orcamentos_repo.items` (same pattern as `build_publico` in `orcamentos_gestao_use_cases.spec.ts`).
- **Postgres include**: `hotel: { include: { enderecos: {...}, tema: { select: { logo_principal: true, cor_primaria: true, ... } } } }`; `map_row` maps `row.hotel.tema ?? null` only when the key exists (other queries do not include `hotel`).
- **Existing fixtures** typed as `OrcamentoPublicoVisualizacao` (MSW handlers, page spec mocks) must add `tema: null` to compile.
- **No `as` casts** in web; `CSSProperties` with custom properties typed via a local `Record<\`--${string}\`, string>` intersection.

## Complexity Tracking

None.
