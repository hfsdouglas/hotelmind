# Implementation Plan: Filtro de Reservas por Período (Datepicker)

**Branch**: `034-reservation-date-filter` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/034-reservation-date-filter/spec.md`

## Summary

Add two date inputs ("Check-in de" / "Check-in até") to the "Gestão de Reservas"
list (`/reservas`) between the search input and the "Pesquisar" button. The
period lives in the URL (`check_in_de`, `check_in_ate`, `YYYY-MM-DD`); when both
params are absent the page resolves the current month (first..last day, browser
local date). An empty param (`check_in_de=`) means "open bound". Changing a date
applies immediately, resets `pagina` to 1 and never yields an inverted range.

The API already filters `GET /reservas` by inclusive check-in bounds and
`ReservaListParams` already carries `check_in_de`/`check_in_ate`, so **no
contract, schema or API production change** is needed. The API only gains
missing tests (filter + cross-hotel isolation). Front-end work: a generic
`addon` slot on the ui `SearchBar` pattern, a pure period helper, a URL-state
hook, a domain wrapper component, page wiring, MSW mock honoring the filter,
and updating existing specs/E2E that assumed an unfiltered list.

## Technical Context

**Language/Version**: TypeScript (strict), Node 20+

**Primary Dependencies**: web: React, React Router (`useSearchParams`), TanStack Query (suspense), `@hotelmind/ui` (`DatePicker`, `Label`, `SearchBar`, `ListPageLayout`); api: Fastify + Zod (unchanged)

**Storage**: N/A (no persistence change; existing Postgres filter on `check_in`)

**Testing**: Vitest + React Testing Library + MSW (web, ui pattern spec), Vitest + Fastify `inject` with in-memory repos (api), Playwright with `VITE_E2E_MOCKS=true` and `page.clock` (E2E)

**Target Platform**: Browser (hotel staff web app), Linux server for API

**Project Type**: pnpm monorepo web application (packages/ui, packages/web, packages/api)

**Performance Goals**: Period change re-renders results within the usual list latency; previous table stays visible during transition (FR-012)

**Constraints**: Tenancy from JWT only (existing); URL state only, no `useState` mirror of URL params; no new runtime deps

**Scale/Scope**: 1 page, 1 ui pattern prop, 1 hook, 1 lib helper, 1 domain component, mock + test updates

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Applies | Status |
|---|---|---|
| I. Contract-First | `ReservaListParams` already has `check_in_de`/`check_in_ate` (`packages/.contracts/src/reservas.ts`). Contract verified first (T001), no change. | PASS |
| II. Clean Architecture | No API layer changes. Web: pure logic in `src/lib/`, URL state in `src/hooks/`, presentational wrapper in `src/components/reservas/`, page only wires. No `components/` in `pages/`. | PASS |
| III. SOLID | `SearchBar` extended via an optional slot (open/closed), no domain text in ui. | PASS |
| IV. Explicit over Implicit | "Today" is passed explicitly to pure helpers (`hoje: Date`) so default-month logic is deterministic; invalid URL fallback is a documented rule (FR-008), not a silent catch. | PASS |
| V. Low Coupling | ui stays router/query-free; hook owns URL access. | PASS |
| VI. Clean Code | snake_case files; named constants for param keys. | PASS |
| VII. Testability | Pure helper unit-tested; hook/component/page specs with MSW; API filter via in-memory repo + `inject`. | PASS |
| Multi-tenancy | Hotel scope from JWT unchanged; new API test asserts cross-hotel isolation with date filter. | PASS |
| TDD | Every production task preceded by a failing spec task. | PASS |

Post-design re-check: PASS (no violations; Complexity Tracking empty).

## Project Structure

### Documentation (this feature)

```text
specs/034-reservation-date-filter/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── url_state.md          # /reservas period URL params + resolution rules
│   ├── search_bar_addon.md   # ui SearchBar `addon` slot
│   └── reservas_list_api.md  # existing GET /reservas period params (unchanged)
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/.contracts/src/reservas.ts                     # verify only (ReservaListParams)

packages/api/src/
├── core/usecases/reservas/listar_reservas_use_case.spec.ts   # + period filter tests
└── routes/reservas/reservas_routes.spec.ts                   # + period filter, 400, isolation

packages/ui/src/patterns/search_bar/
├── search_bar.tsx            # + optional `addon?: ReactNode` between input and button
├── search_bar.spec.tsx       # + addon specs
└── search_bar.stories.tsx    # + WithAddon story

packages/web/src/
├── lib/periodo_check_in.ts (+ .spec.ts)                       # pure helpers
├── hooks/use_filtro_periodo_check_in.ts (+ .spec.tsx)         # URL state
├── components/reservas/filtro_periodo_check_in.tsx (+ .spec.tsx)  # two DatePickers
├── pages/app/reservas/index.tsx                               # wiring
├── pages/app/reservas/index.spec.tsx                          # + period scenarios
├── pages/app/reservas/index.suspense.spec.tsx                 # fixed clock
├── pages/app/reservas/reservas_pages.spec.tsx                 # verify still green
├── mocks/reservas/reservas_handlers.ts                        # honor check_in_de/ate
└── tests/reservas/
    ├── reservas.e2e.ts                     # fixed clock for existing test
    ├── calendario_status_cores.e2e.ts      # fixed clock / URL period for list assertion
    └── reservas_filtro_periodo.e2e.ts      # NEW: one test block per user story
```

**Structure Decision**: Front-end-only feature across `packages/ui` (generic slot)
and `packages/web` (domain wiring), plus API test hardening. No new package, no
contract or schema change.

## Design Notes

- **SearchBar `addon`**: rendered inside the `<form>` after the input wrapper and
  before the submit button, wrapped in a `div` with `flex shrink-0 items-center gap-2`.
  Form uses `flex-wrap` on small screens so nothing overlaps. Absence of `addon`
  keeps the current DOM.
- **Period resolution** (`resolver_periodo_check_in(raw, hoje)`): see
  [contracts/url_state.md](./contracts/url_state.md).
- **Writes** (`use_filtro_periodo_check_in`): always writes both keys (empty
  string kept as `key=`), sets `pagina=1`, preserves all other params, runs
  inside `startTransition`, uses the functional `setSearchParams(prev => ...)`
  form. Returns `isPending`; the page passes `isPending || periodo_pending` to
  `PagedDataTable`.
- **Inverted range**: `ajustar_periodo(atual, campo, valor)` moves the other
  bound to `valor` when it would invert; open bounds are never auto-filled.
- **Query**: `queryKey` and `queryFn` both include `check_in_de`/`check_in_ate`
  (omitted when open) so each period is cached separately.
- **"Mais filtros"**: unchanged; period not counted and not cleared there.
- **MSW**: `GET /reservas` handler filters fixtures by `check_in` string compare
  when params are non-empty (mirrors in-memory repo); other params still ignored.
- **Tests and clock**: Vitest uses `vi.useFakeTimers({ shouldAdvanceTime: true })`
  + `vi.setSystemTime(...)`; Playwright uses `page.clock.setFixedTime(...)`
  (existing pattern in `tests/utils/calendario_reservas.ts`). Mock fixtures are
  mostly December 2026, so existing list tests fix the clock to 2026-12-01.

## Complexity Tracking

No violations.
