# Tasks: Sidebar Menu Search

**Input**: Design documents from `/specs/035-sidebar-menu-search/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/sidebar_search_ui.md, quickstart.md

**Tests**: Mandatory (TDD, constitution VII). Every test task precedes the production task it drives and MUST fail (Red) before the production task starts.

**Ownership**: tasks whose description starts with **TEST:** write tests, MSW mocks or fixtures → `qa-tester`. All other tasks are production → `fullstack-specialist`.

**Scope**: `packages/web` only. No change to `packages/.contracts` (`RotaMenu` consumed as-is), `packages/api`, `packages/admin` or `packages/ui`. No back-end phase (no server interaction; no in-memory fakes, entities, use cases or routes needed).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 filter while typing (P1) · US2 empty state & clearing (P2) · US4 hotel/permission isolation (P2) · US3 menu colors (P3)

## Path Conventions

All paths relative to repo root. Run only the specs touched by each task: `cd packages/web && pnpm exec vitest run <path>`.

---

## Phase 1: Setup (Contracts check)

- [X] T001 Confirm no contract change: verify `packages/.contracts/src/rotas.ts` `RotaMenu` (`modulo`, `recurso`, `rota`, `icone?`, `ordem`) covers the feature and that `packages/web/src/types/auth.ts` re-exports it; record "no change" (no file edits expected)

---

## Phase 2: Foundational (pure navigation helper, blocks all stories)

**Purpose**: Extract and extend the navigation view model so filtering is pure and testable (data-model.md).

- [X] T002 TEST: Write failing specs in `packages/web/src/components/layout/sidebar_navigation.spec.ts` for `buildNavigation(rotas)`: sorts by `ordem`; groups by `modulo` in first-seen order; unknown/missing `icone` falls back to `LayoutDashboard`; a module whose single resource has `rota: '/'` becomes a direct link `{ module, href: '/' }` with no `resources` and `matchLabels: [<recurso>]`; other entries have `matchLabels: []`
- [X] T003 TEST: In `packages/web/src/components/layout/sidebar_navigation.spec.ts` add failing specs for `normalizeSearchTerm(value)` ("value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()": `"  ORÇAMENTO "` → `"orcamento"`, `"   "` → `""`) and `filterNavigation(entries, query)`: blank/whitespace query returns input unchanged; module-label match keeps all resources ("reser" → Reservas with Calendário + Orçamentos); resource-only match keeps only matching resources ("calend" → Reservas with only Calendário); accent/case-insensitive ("CONFIGURACOES" → Configurações; "orcamento" → Orçamentos); direct link matches by module label and by `matchLabels` ("dash" → the Geral direct-link entry, matched via `matchLabels: ["Dashboard"]`; "geral" → same entry); non-matching entries dropped; input order preserved; special characters literal ("(" , "*", "." return `[]` without throwing); result is always a subset of the input (never adds entries)
- [X] T004 Create `packages/web/src/components/layout/sidebar_navigation.ts`: move `NavResource`, `NavEntry` (add `matchLabels: string[]`), `ICON_MAP` and `buildNavigation` out of `packages/web/src/components/layout/sidebar.tsx`; add `normalizeSearchTerm` and `filterNavigation` per data-model.md filter rules (literal `String.prototype.includes`, no RegExp); update `sidebar.tsx` to import them with no behavior change; make T002/T003 green and keep `packages/web/src/components/layout/sidebar.spec.tsx` green

**Checkpoint**: helper green; sidebar behaves exactly as before (FR-016).

---

## Phase 3: User Story 1 — Filtrar o menu enquanto digita (Priority: P1) MVP

**Goal**: Search field between the user card and the nav; live filtering; matching modules auto-expanded; clicking a result navigates, closes and clears.

**Independent Test**: Open the sidebar, type "calend": only "Reservas" visible, expanded, with "Calendário"; click it → navigates and `onClose` called.

### Tests for User Story 1

- [X] T005 [P] [US1] TEST: Write failing specs in `packages/web/src/components/layout/sidebar_search.spec.tsx` for `SidebarSearch` (`value`, `onChange`, `onClear`): renders a `searchbox` named "Filtrar menu" with placeholder "Buscar no menu"; renders no button and no form; typing calls `onChange` with the current text per keystroke; pressing Enter calls neither `onClear` nor submits
- [X] T006 [P] [US1] TEST: Extend `packages/web/src/components/layout/sidebar.spec.tsx`: replace the fixture with Geral/Dashboard (`/`, rendered as direct link labelled "Geral"), Reservas: Calendário (`/reservas/calendario`) + Orçamentos (`/reservas/orcamentos`), Configurações: Hotel (`/configuracoes/hotel`); update the existing "renders navigation links from rotas" test to expect "Geral" instead of "Dashboard" (direct-link label); add failing tests: searchbox "Filtrar menu" is rendered before the navigation links (DOM order: after hotel name, before first nav item); "calend" shows only Reservas with link "Calendário" visible and hides "Orçamentos", "Hotel", "Geral"; "reser" shows Calendário and Orçamentos; "CONFIGURACOES" shows link "Hotel"; "dash" shows only the link "Geral" (matched by its resource label "Dashboard"); a term matching resources in two modules shows both modules' matching links at once; clicking a filtered link calls `onClose` and the searchbox value becomes ""; while searching, clicking a module header hides its links but keeps the term; no MSW request is issued while typing (assert via `server.events.on('request:start', ...)` counter from `packages/web/src/mocks/server.ts` staying at 0)
- [X] T007 [P] [US1] TEST: Create `packages/web/src/mocks/auth/auth_rotas_fixture.ts` exporting `menu_rotas_fixture: RotaMenu[]` (Geral/Dashboard `/` icone `LayoutDashboard`; Reservas: Calendário `/reservas/calendario`, Orçamentos `/reservas/orcamentos` icone `CalendarDays`; Comercial: Parceiros `/comercial/parceiros` icone `Handshake`; Configurações: Hotel `/configuracoes/hotel` icone `Settings`; increasing `ordem`; ids `rota-1..n`) and return it as `rotas` from both the login and `/auth/me` handlers in `packages/web/src/mocks/auth/auth_handlers.ts`; then run the specs that consume these handlers (`packages/web/src/hooks/use_login.spec.tsx`, `packages/web/src/hooks/use_rotas_sync.spec.tsx`, `packages/web/src/pages/auth/login.spec.tsx`, `packages/web/src/contexts/auth_context.spec.tsx`, `packages/web/src/pages/_layouts/app.spec.tsx`) and update only expectations that asserted `rotas: []` from the mock
- [X] T008 [US1] TEST: Write failing Playwright spec `packages/web/src/tests/navegacao/sidebar_busca.e2e.ts` (depends on T007): `login_as_staff` (`packages/web/src/tests/utils/login_as_staff.ts`), click button "Menu", fill searchbox "Filtrar menu" with "calend", expect link "Calendário" visible and link "Orçamentos" hidden, click "Calendário", expect URL `/reservas/calendario`, reopen the menu and expect the searchbox empty and all modules listed

### Implementation for User Story 1

- [X] T009 [P] [US1] Create `packages/web/src/components/layout/sidebar_search.tsx` per `specs/035-sidebar-menu-search/contracts/sidebar_search_ui.md`: `Input` from `@hotelmind/ui` with `type="search"`, `aria-label="Filtrar menu"`, `placeholder="Buscar no menu"`, decorative lucide `Search` icon (`aria-hidden="true"`) absolutely positioned left, `pl-9`; controlled via `value`/`onChange`; no form, no button (makes T005 green)
- [X] T010 [US1] Update `packages/web/src/components/layout/sidebar.tsx`: add `query` state; render `SidebarSearch` in a `shrink-0` wrapper between `<Separator />` and `<nav>` (outside the scroll area); compute `filterNavigation(buildNavigation(session.rotas ?? []), query)`; `isSearching = normalizeSearchTerm(query) !== ''`; add `collapsedWhileSearching` set (reset when the term becomes blank); `isExpanded = isSearching ? !collapsedWhileSearching.has(module) : openModule === module`; header click while searching toggles the set without touching `openModule` or the term; while searching remove the `max-h-64` cap (e.g. `max-h-none`); every `NavLink` `onClick` clears the term then calls `onClose` (makes T006 and T008 green)

**Checkpoint**: US1 fully functional and testable on its own (MVP).

---

## Phase 4: User Story 2 — Nenhum resultado e limpeza do filtro (Priority: P2)

**Goal**: "Nenhum item encontrado" status; Esc / blank text restores the normal menu and previous expansion.

**Independent Test**: Type "xyz" → status "Nenhum item encontrado"; press Esc → empty field, full menu, previously opened module still open.

### Tests for User Story 2

- [X] T011 [P] [US2] TEST: In `packages/web/src/components/layout/sidebar_search.spec.tsx` add a failing test: pressing Escape in the searchbox calls `onClear` once and the keydown does not propagate to a parent `onKeyDown` handler
- [X] T012 [P] [US2] TEST: In `packages/web/src/components/layout/sidebar.spec.tsx` add failing tests: "xyz" shows `role="status"` with "Nenhum item encontrado" and no nav links; whitespace-only "   " shows the full menu and no status; with module "Reservas" opened by click before searching, typing "hotel" then clearing the text shows the full menu with Reservas still expanded and Configurações collapsed; Escape in the searchbox clears it and restores the full menu; a session with `rotas: []` shows no status when the term is empty and shows "Nenhum item encontrado" when typing "a"
- [X] T013 [US2] TEST: Extend `packages/web/src/tests/navegacao/sidebar_busca.e2e.ts` with a second test: fill "xyz" → expect text "Nenhum item encontrado"; press Escape → expect searchbox value "" and link/button "Reservas" visible again

### Implementation for User Story 2

- [X] T014 [P] [US2] Update `packages/web/src/components/layout/sidebar_search.tsx`: `onKeyDown` handles `Escape` by calling `onClear()` and `event.stopPropagation()` (makes T011 green)
- [X] T015 [US2] Update `packages/web/src/components/layout/sidebar.tsx`: pass `onClear={() => setQuery('')}`; when `isSearching` and the filtered list is empty render `<p role="status">Nenhum item encontrado</p>` inside `<nav>` styled `px-3 py-6 text-center text-sm text-primary-foreground/70` (makes T012 and T013 green)

**Checkpoint**: US1 + US2 work independently.

---

## Phase 5: User Story 4 — Isolamento por hotel e permissão (Priority: P2)

**Goal**: Search never reveals items outside the current session's menu.

**Independent Test**: Hotel B session without "Usuários"; type "usu" → "Nenhum item encontrado", no link to `/usuarios`.

### Tests for User Story 4

- [X] T016 [US4] TEST: In `packages/web/src/components/layout/sidebar.spec.tsx` add a cross-hotel isolation test: render with a Hotel B session (`hotel.id: 'h2'`, rotas without "Usuários") after defining a Hotel A rotas array containing Acesso/Usuários (`/usuarios`) in the same file; type "usu" → expect "Nenhum item encontrado" and `queryByRole('link', { name: 'Usuários' })` to be null; and for terms "a", "re", "hotel" every rendered link `href` belongs to Hotel B's rotas

### Implementation for User Story 4

- [X] T017 [US4] Verify `packages/web/src/components/layout/sidebar.tsx` derives the menu only from `session.rotas` (no other source, no cache across sessions) and make T016 green; expected to pass with T010/T015 already in place (no code change unless the test fails)

---

## Phase 6: User Story 3 — Visual consistente com o menu (Priority: P3)

**Goal**: Field uses the sidebar's `primary-*` tokens in both themes and with hotel primary customization.

**Independent Test**: Component spec asserts token classes; manual check in light/dark (quickstart.md).

### Tests for User Story 3

- [X] T018 [US3] TEST: In `packages/web/src/components/layout/sidebar_search.spec.tsx` add a failing test asserting the searchbox has classes `bg-primary-deeper`, `border-primary`, `text-primary-foreground`, `placeholder:text-primary-foreground/60` and a `focus-visible:ring-` class in the `primary-foreground` tone, that the icon (`svg[aria-hidden="true"]`) has `text-primary-foreground/70`, and that no class contains a hardcoded palette color (`white`, `gray-`, `slate-`, `#`)

### Implementation for User Story 3

- [X] T019 [US3] Update `packages/web/src/components/layout/sidebar_search.tsx` `className` (via `cn`) to `border-primary bg-primary-deeper text-primary-foreground placeholder:text-primary-foreground/60 focus-visible:ring-primary-foreground/70` and the icon to `text-primary-foreground/70` (makes T018 green); visually check light/dark per `specs/035-sidebar-menu-search/quickstart.md`

---

## Phase 7: Polish & Cross-Cutting

- [ ] T020 Run `cd packages/web && pnpm exec vitest run src/components/layout/sidebar_navigation.spec.ts src/components/layout/sidebar_search.spec.tsx src/components/layout/sidebar.spec.tsx` plus the specs touched in T007, and `pnpm exec playwright test src/tests/navegacao/sidebar_busca.e2e.ts`; all green
- [X] T021 Run Biome from repo root: `pnpm exec biome check --write packages/web/src/components/layout packages/web/src/mocks/auth packages/web/src/tests/navegacao`; zero remaining issues
- [ ] T022 [P] Update the "Dynamic Sidebar" section of `packages/web/CLAUDE.md` with one bullet: menu search filters `session.rotas` client-side via `components/layout/sidebar_navigation.ts` (only if the maintainer approves editing CLAUDE.md; otherwise skip)

---

## Dependencies & Execution Order

- T001 → T002/T003 → T004 (foundational, blocks all stories).
- US1: T005, T006, T007 in parallel → T008 (needs T007) → T009 (needs T005) → T010 (needs T004, T006, T009).
- US2 (after US1, same files): T011, T012 in parallel → T013 → T014 → T015.
- US4 (after T015): T016 → T017.
- US3 (after T009; independent of US2/US4 logic): T018 → T019.
- Polish: T020 → T021; T022 any time after T010.

### Parallel Examples

- qa-tester, Phase 3: T005 (`sidebar_search.spec.tsx`), T006 (`sidebar.spec.tsx`), T007 (`mocks/auth/*`) at once.
- qa-tester, Phase 4: T011 and T012 at once.
- fullstack-specialist: T009 in parallel with T006 being finished; T014 in parallel with T012.

## Implementation Strategy

1. MVP = Phases 1–3 (US1): search field, live filter, auto-expand, clear on navigate.
2. Add US2 (empty state, Esc/blank restore), then US4 isolation test, then US3 token styling.
3. Each phase ends with its specs green; finish with T020/T021.

## Ownership Summary

- **qa-tester (TEST:)**: T002, T003, T005, T006, T007, T008, T011, T012, T013, T016, T018
- **fullstack-specialist**: T001, T004, T009, T010, T014, T015, T017, T019, T020, T021, T022
