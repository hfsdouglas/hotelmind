---

description: "Task list for 034-reservation-date-filter"
---

# Tasks: Filtro de Reservas por Período (Datepicker)

**Input**: Design documents from `/specs/034-reservation-date-filter/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Mandatory (TDD is a project principle). Every production task is preceded by a failing test task.

**Owner tags**: tasks marked **[TEST]** write or update tests/test infrastructure (specs, MSW mocks, E2E) and belong to `qa-tester`. Unmarked tasks are production code and belong to `fullstack-specialist`.

**Organization**: contracts → (no data model change) → backend tests → ui pattern → web lib/hook → per user story (component/page specs → components → page) → E2E per story → Biome.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1, US2, US3 (from spec.md)

---

## Phase 1: Setup (Contracts)

**Purpose**: Contract-first verification. No new dependencies, no data model or migration.

- [X] T001 Verify `ReservaListParams` in packages/.contracts/src/reservas.ts already declares `check_in_de?: string` and `check_in_ate?: string` (format `YYYY-MM-DD`) and that `reservasService.list` in packages/web/src/api/reservas.service.ts forwards them as query params; make NO change unless a field is missing (then add it to the contract first). See specs/034-reservation-date-filter/contracts/reservas_list_api.md.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: API safety net, ui slot, pure period logic, URL-state hook and mock behavior used by every story.

### Backend (in-memory fakes, tests first; API production code already exists)

- [X] T002 [P] **[TEST]** Add period-filter cases to packages/api/src/core/usecases/reservas/listar_reservas_use_case.spec.ts using `InMemoryReservaRepository`: fixtures with `check_in` 2026-10-31, 2026-11-01, 2026-11-30, 2026-12-01 for `hotel_id` A plus a 2026-11-10 reservation for hotel B. Assert: `check_in_de=2026-11-01&check_in_ate=2026-11-30` returns exactly the 11-01 and 11-30 reservations of hotel A (inclusive bounds); only `check_in_de` returns check-ins on/after; only `check_in_ate` returns on/before; `de > ate` returns `data: []` and `total: 0`; hotel B's reservation never appears for hotel A.
- [X] T003 [P] **[TEST]** Add `GET /reservas` period cases to packages/api/src/routes/reservas/reservas_routes.spec.ts via Fastify `inject`: 200 with inclusive filtering and `meta.total` matching; 400 for `check_in_de=2026/12/01` and for `check_in_ate=abc`; cross-hotel isolation (hotel A token with the period never returns hotel B reservations with the same check-in dates; there is no hotel param in the querystring).
- [ ] T004 Only if T002/T003 fail: fix the filter in packages/api/src/core/repositories/reservas/in-memory/in_memory_reserva_repository.ts and/or packages/api/src/core/repositories/reservas/implementation/postgres_reserva_repository.ts (inclusive `>= de` / `<= ate` on `check_in`, scoped by `hotel_id`). Do not change `list_reservas_query_schema` or the contract.

### ui pattern: SearchBar `addon` slot (contracts/search_bar_addon.md)

- [X] T005 [P] **[TEST]** Extend packages/ui/src/patterns/search_bar/search_bar.spec.tsx: (a) without `addon` the form contains only the input, clear button (when text) and "Pesquisar" button; (b) with `addon={<span>extra</span>}` the addon is rendered inside the form, after the input and before the "Pesquisar" button (assert DOM order with `compareDocumentPosition`), inside an element with `data-slot="search-bar-addon"`; (c) clicking a `type="button"` element inside the addon does not call `onSearch`.
- [X] T006 Add optional `addon?: ReactNode` to `SearchBarProps` in packages/ui/src/patterns/search_bar/search_bar.tsx; render `{addon && <div data-slot="search-bar-addon" className="flex shrink-0 items-center gap-2">{addon}</div>}` between the input wrapper and the submit button; add `flex-wrap md:flex-nowrap` to the form so narrow screens wrap without overlap. No domain text.
- [X] T007 Add a `WithAddon` story to packages/ui/src/patterns/search_bar/search_bar.stories.tsx rendering two `DatePicker`s (from `../../components/date_picker/date_picker`) each with an sr-only `Label` ("Início" / "Fim") as the addon; ensure the axe spec packages/ui/src/tests/a11y.spec.tsx still passes.

### web: pure period helpers (data-model.md)

- [X] T008 [P] **[TEST]** Create packages/web/src/lib/periodo_check_in.spec.ts covering: `periodo_mes_atual(new Date(2026, 10, 23))` → `{ check_in_de: '2026-11-01', check_in_ate: '2026-11-30' }`; Feb 2028 → `2028-02-29`; Dec 2026 → `2026-12-31`; `is_data_iso_valida` true for `2026-12-01`, false for `2026-13-45`, `2026-02-30`, `abc`, `''`, `2026/12/01`; `resolver_periodo_check_in` for every row of contracts/url_state.md "Examples" (both null → month; `''` → open bound; one present + one null → other open; malformed or `de > ate` → month); `ajustar_periodo` sets a bound, moves the other bound to the same value when it would invert (both directions), sets `undefined` for `''`, and never fills an open bound.
- [X] T009 Implement packages/web/src/lib/periodo_check_in.ts exporting type `PeriodoCheckIn` and `periodo_mes_atual(hoje: Date)`, `is_data_iso_valida(valor: string)`, `resolver_periodo_check_in(raw: { de: string | null; ate: string | null }, hoje: Date)`, `ajustar_periodo(atual, campo: 'check_in_de' | 'check_in_ate', valor: string)`. Validation: "matches `^\d{4}-\d{2}-\d{2}$` AND is a real calendar date"; valid period: "each non-empty bound valid AND, when both set, `de <= ate`". Export named constants `PARAM_CHECK_IN_DE = 'check_in_de'` and `PARAM_CHECK_IN_ATE = 'check_in_ate'`. No `Date` read inside (today is injected).

### web: URL-state hook (contracts/url_state.md)

- [X] T010 [P] **[TEST]** Create packages/web/src/hooks/use_filtro_periodo_check_in.spec.tsx (renderHook inside `MemoryRouter` with `initialEntries`, fake `Date` via `vi.useFakeTimers({ shouldAdvanceTime: true })` + `vi.setSystemTime(new Date(2026, 10, 23))`, plus a location probe): no params → returns `2026-11-01`/`2026-11-30` and does not write the URL; `setPeriodo('check_in_de', '2026-12-01')` from `?pagina=3&busca=Maria&status=confirmada` would invert the default month, so it writes `check_in_de=2026-12-01&check_in_ate=2026-12-01` (adjusted via `ajustar_periodo`); `setPeriodo('check_in_ate', '2026-11-20')` from no params writes `check_in_de=2026-11-01&check_in_ate=2026-11-20`; every write sets `pagina=1` and keeps `busca`/`status`; clearing writes `check_in_ate=` (key present, empty) and the hook returns `undefined` for it; `?check_in_de=&check_in_ate=` returns both `undefined`; malformed URL returns month default.
- [X] T011 Implement packages/web/src/hooks/use_filtro_periodo_check_in.ts: reads `useSearchParams`, resolves with `resolver_periodo_check_in(raw, new Date())`, exposes `{ check_in_de, check_in_ate, setPeriodo(campo, valor), isPending }`; `setPeriodo` computes `ajustar_periodo`, then inside `startTransition` calls `setSearchParams(prev => …)` writing BOTH keys (open bound as empty string, never deleted), `pagina=1`, preserving all other params. Do not modify packages/web/src/hooks/use_paginacao.ts.

### web: MSW mock and existing tests

- [X] T012 **[TEST]** Update the `GET ${BASE_URL}/reservas` handler in packages/web/src/mocks/reservas/reservas_handlers.ts to read `check_in_de`/`check_in_ate` from `new URL(request.url).searchParams` and filter `reservas` by `check_in` string comparison (inclusive) when non-empty; `meta.total` = filtered length. Other params stay ignored.
- [X] T013 [P] **[TEST]** Make existing list tests independent of the default month by opening the list with an explicit open period: packages/web/src/pages/app/reservas/index.spec.tsx (`MemoryRouter initialEntries={['/reservas?check_in_de=&check_in_ate=']}`), packages/web/src/pages/app/reservas/index.suspense.spec.tsx (same entry or fixed system time 2026-12-01), packages/web/src/tests/reservas/reservas.e2e.ts and packages/web/src/tests/reservas/calendario_status_cores.e2e.ts (`page.goto('/reservas?check_in_de=&check_in_ate=')` where they open the list). Verify packages/web/src/pages/app/reservas/reservas_pages.spec.tsx still passes (its `server.use` overrides ignore the new params); adjust only if needed.

**Checkpoint**: API covered, ui slot ready, period logic and hook green, mocks honor the filter.

---

## Phase 3: User Story 1 - Ver as reservas do mês atual por padrão (Priority: P1) MVP

**Goal**: `/reservas` without period params shows the current month in two date fields between search and "Pesquisar", and lists only reservations with check-in in that month.

**Independent Test**: Clock 2026-11-23 → fields 01/11/2026 and 30/11/2026, list shows "Nenhuma reserva encontrada." (mock fixtures are December); clock 2026-12-15 → all December fixtures (RES-0001, RES-0101, RES-0102, RES-0103, RES-0104) listed.

### Tests for User Story 1 (write first, must fail)

- [X] T014 [P] [US1] **[TEST]** Create packages/web/src/components/reservas/filtro_periodo_check_in.spec.tsx: renders two textboxes with accessible names "Check-in de" and "Check-in até"; displays `check_in_de='2026-11-01'`/`check_in_ate='2026-11-30'` as `01/11/2026`/`30/11/2026`; undefined values render empty inputs; typing a full `05/12/2026` in "Check-in de" calls `onChange('check_in_de', '2026-12-05')`; clearing a field calls `onChange(campo, '')`; partial input (`12/1`) does not call `onChange`.
- [X] T015 [P] [US1] **[TEST]** Add to packages/web/src/pages/app/reservas/index.spec.tsx (MemoryRouter at `/reservas`, fake system time): at 2026-11-23 the fields show `01/11/2026` and `30/11/2026`, both are inside the search form before the "Pesquisar" button, the request received by MSW (spy via `server.use` wrapper or request listener) has `check_in_de=2026-11-01&check_in_ate=2026-11-30`, and "Nenhuma reserva encontrada." is shown; at 2026-12-15 RES-0001 and RES-0104 rows are listed.
- [X] T016 [P] [US1] **[TEST]** Create packages/web/src/tests/reservas/reservas_filtro_periodo.e2e.ts with a `test.describe('US1 - mês atual por padrão')` block: `page.clock.setFixedTime(new Date(2026, 10, 23))`, login (reuse packages/web/src/tests/utils/login_as_staff.ts), `goto('/reservas')`, expect fields `01/11/2026`/`30/11/2026` and "Nenhuma reserva encontrada."; second test at `new Date(2026, 11, 15)` expects RES-0001 and RES-0104 rows.

### Implementation for User Story 1

- [X] T017 [US1] Create packages/web/src/components/reservas/filtro_periodo_check_in.tsx: presentational `FiltroPeriodoCheckIn({ check_in_de, check_in_ate, onChange })` rendering two `DatePicker`s from `@hotelmind/ui` (ids `filtro-check-in-de` / `filtro-check-in-ate`, width ~`w-36`) each with an sr-only `Label` "Check-in de" / "Check-in até"; `onChange(campo, valor)` forwards the DatePicker value (`''` when cleared). No router/query access.
- [X] T018 [US1] Wire the filter in packages/web/src/pages/app/reservas/index.tsx: call `useFiltroPeriodoCheckIn()`, pass `addon={<FiltroPeriodoCheckIn check_in_de={...} check_in_ate={...} onChange={setPeriodo} />}` to `SearchBar`, add `check_in_de`/`check_in_ate` (undefined when open) to both `queryKey` and `queryFn` of `PagedDataTable`, and pass `isPending={isPending || periodo_pending}`. Leave the "Mais filtros" popover, its counter and "Limpar filtros" untouched.

**Checkpoint**: US1 fully functional and testable (T014–T016 green).

---

## Phase 4: User Story 2 - Escolher outro período de check-in (Priority: P1)

**Goal**: Changing dates filters immediately, persists in the URL, resets to page 1, keeps other filters, and never inverts.

**Independent Test**: From `/reservas` (clock 2026-12-15) set 05/12/2026–10/12/2026 → only RES-0104 and RES-0103; URL has both params; reload keeps them.

### Tests for User Story 2 (write first, must fail)

- [X] T019 [P] [US2] **[TEST]** Add to packages/web/src/pages/app/reservas/index.spec.tsx (clock 2026-12-15): typing 05/12/2026 and 10/12/2026 lists only RES-0104 and RES-0103 and the location search contains `check_in_de=2026-12-05&check_in_ate=2026-12-10`; starting from `?pagina=3&busca=Maria&status=confirmada` a date change yields `pagina=1` and keeps `busca`/`status`; with "Check-in até" 10/12/2026, typing "Check-in de" 15/12/2026 sets "Check-in até" to 15/12/2026 (and the reverse); opening `?check_in_de=2026-12-01&check_in_ate=2026-12-31` pre-fills fields; clicking "Limpar filtros" in "Mais filtros" (with status set) keeps both period params; `?check_in_de=2026-13-45` falls back to the month default.
- [X] T020 [P] [US2] **[TEST]** Add `test.describe('US2 - escolher outro período')` to packages/web/src/tests/reservas/reservas_filtro_periodo.e2e.ts: clock 2026-12-15, set 05/12/2026–10/12/2026 by typing, expect only RES-0104 and RES-0103 rows and URL params; `page.reload()` keeps fields and rows; pick a date through the calendar button ("Abrir calendário") to verify picker selection applies; inverted-range adjustment.

### Implementation for User Story 2

- [X] T021 [US2] Ensure packages/web/src/pages/app/reservas/index.tsx and packages/web/src/hooks/use_filtro_periodo_check_in.ts satisfy T019/T020: `setPeriodo` routes through `ajustar_periodo` (single URL update for both bounds), searching via "Pesquisar" keeps the period (SearchBar `setParam('busca', …)` preserves other params), and the previous table stays visible during the transition. Fix only what the failing specs expose.

**Checkpoint**: US1 and US2 green.

---

## Phase 5: User Story 3 - Remover limites do período (Priority: P2)

**Goal**: Clearing a field opens that bound; clearing both shows all reservations; opening `/reservas` without params restores the month.

**Independent Test**: Clock 2026-11-23, clear both fields → all five December fixtures listed; reload keeps fields empty; navigate via sidebar "Reservas" (or `goto('/reservas')`) → back to 01/11–30/11.

### Tests for User Story 3 (write first, must fail)

- [X] T022 [P] [US3] **[TEST]** Add to packages/web/src/pages/app/reservas/index.spec.tsx (clock 2026-11-23): clearing "Check-in até" writes `check_in_ate=` and the MSW request omits `check_in_ate` (list shows December fixtures since open end); clearing both lists all five fixtures; rendering `?check_in_de=&check_in_ate=` shows empty fields; rendering `/reservas` shows the month again.
- [X] T023 [P] [US3] **[TEST]** Add `test.describe('US3 - remover limites')` to packages/web/src/tests/reservas/reservas_filtro_periodo.e2e.ts: clock 2026-11-23, clear both fields (select-all + Backspace) → RES-0001…RES-0104 listed; `page.reload()` keeps both fields empty; `goto('/reservas')` → `01/11/2026`/`30/11/2026` and empty list.

### Implementation for User Story 3

- [X] T024 [US3] Make T022/T023 pass in packages/web/src/components/reservas/filtro_periodo_check_in.tsx and packages/web/src/hooks/use_filtro_periodo_check_in.ts: cleared value `''` is forwarded and persisted as an empty-but-present URL key; open bounds are sent as `undefined` (omitted) to `reservasService.list`.

**Checkpoint**: All stories independently functional.

---

## Phase 6: Polish & Cross-Cutting

- [X] T025 Run `pnpm biome check --write` on the touched files (packages/ui/src/patterns/search_bar/, packages/web/src/lib/periodo_check_in*.ts, packages/web/src/hooks/use_filtro_periodo_check_in*, packages/web/src/components/reservas/filtro_periodo_check_in*, packages/web/src/pages/app/reservas/, packages/web/src/mocks/reservas/reservas_handlers.ts, packages/web/src/tests/reservas/, packages/api/src/**/reservas/*.spec.ts) and fix remaining diagnostics.
- [X] T026 **[TEST]** Run only the specs listed in specs/034-reservation-date-filter/quickstart.md (API, ui pattern + a11y, web unit, E2E) and confirm green; report any unrelated failure (packages/ui has unrelated uncommitted edits in calendar/date_picker/input/select/textarea).

---

## Dependencies & Execution Order

- Phase 1 (T001) → Phase 2.
- Phase 2: T002/T003 parallel → T004 (conditional). T005 → T006 → T007. T008 → T009 → T010 → T011. T012 and T013 independent of the above (T013 depends on nothing new: explicit open-period params are harmless before the feature exists).
- Phase 3 (US1) needs T006, T009, T011, T012. T014–T016 before T017–T018.
- Phase 4 (US2) and Phase 5 (US3) need US1's component and page wiring (T017, T018); US2 and US3 can then run in parallel (same files touched in T021/T024, so serialize those two production tasks).
- Phase 6 last.

### Parallel Opportunities

- T002, T003, T005, T008, T012, T013 (different files, all tests).
- T014, T015, T016 (component spec, page spec, E2E).
- T019+T020 alongside T022+T023 (page spec edits in the same file should be merged by one owner sequentially).

### Parallel Example: User Story 1

```text
qa-tester:            T014 filtro_periodo_check_in.spec.tsx | T015 index.spec.tsx | T016 reservas_filtro_periodo.e2e.ts
fullstack-specialist: T017 filtro_periodo_check_in.tsx → T018 index.tsx
```

## Implementation Strategy

1. MVP = Phases 1–3 (default current month visible and filtering).
2. Add US2 (change period) → ship.
3. Add US3 (open bounds) → ship.
4. Polish (Biome, targeted test run).

## Ownership Summary

- **qa-tester ([TEST])**: T002, T003, T005, T008, T010, T012, T013, T014, T015, T016, T019, T020, T022, T023, T026
- **fullstack-specialist**: T001, T004 (conditional), T006, T007, T009, T011, T017, T018, T021, T024, T025
