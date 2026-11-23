# Implementation Plan: Sidebar Menu Search

**Branch**: `035-sidebar-menu-search` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/035-sidebar-menu-search/spec.md`

## Summary

Add a client-side search field to the `web` sidebar (`packages/web/src/components/layout/sidebar.tsx`), between the user-card header and the `<nav>`. The navigation tree already built from `session.rotas` is filtered in memory (accent/case-insensitive substring on module and resource labels), matching modules auto-expand, an empty state "Nenhum item encontrado" is shown, Esc / empty input / clicking a link clears the term. No API, contract or back-end change. Pure filtering logic is extracted into a tested helper module; the input is a small presentational component in `components/layout/` built on the `Input` primitive from `@hotelmind/ui`, styled with the sidebar's `primary-*` tokens.

## Technical Context

**Language/Version**: TypeScript (strict), React 18 (existing `web` stack)

**Primary Dependencies**: `@hotelmind/ui` (`Input`, `cn`), `lucide-react` (`Search`), React Router (`NavLink`, `useLocation`); no new dependencies

**Storage**: N/A (ephemeral `useState` for the search term; never persisted, never in URL)

**Testing**: Vitest + React Testing Library (component + pure helper specs), MSW (session fixture for E2E login), Playwright (E2E in `src/tests/navegacao/`)

**Target Platform**: Browser (web app, port 5173)

**Project Type**: Web front-end (`packages/web`) only

**Performance Goals**: Re-filter per keystroke well under 100 ms for menus up to 100 items (synchronous in-memory filter over a few dozen items; no debounce needed)

**Constraints**: Zero network requests caused by search; only items already in `session.rotas` may appear (tenancy/permission); colors only via existing sidebar tokens (`primary-deep`, `primary-deeper`, `primary-darkest`, `primary`, `primary-foreground/xx`), no hardcoded colors, so hotel theme customization and dark mode keep working

**Scale/Scope**: 1 component modified, 1 component + 1 helper module created, 1 MSW fixture, 1 E2E spec

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Contract-First | PASS | No shared shape changes. `RotaMenu` (`packages/.contracts/src/rotas.ts`) is consumed as-is; the view models `NavEntry`/`NavResource` are web-internal and derived from `RotaMenu`. |
| II. Layer boundaries | PASS | Pure filtering logic (`sidebar_navigation.ts`) has no React/router dependency; presentational `SidebarSearch`; `Sidebar` composes them. No server data mirrored into state (only the ephemeral term). |
| III. SOLID | PASS | Single responsibility: build vs. filter vs. render split into separate units. |
| IV. Explicit over Implicit | PASS | `filterNavigation(entries, term)` is pure; the input is fully controlled (`value`, `onChange`, `onClear`). |
| V. Low coupling | PASS | `SidebarSearch` knows nothing about navigation; the helper knows nothing about the UI. |
| VI. Clean Code / snake_case files | PASS | New files: `sidebar_navigation.ts`, `sidebar_search.tsx` (+ specs). |
| VII. Testability / TDD | PASS | Helper specs and component specs written first and failing; E2E per user story journey. |
| Multi-tenancy | PASS | Search reads only `session.rotas` (already scoped by `hotel_id` from the JWT at login); FR-015 isolation scenario covered by a component test with a Hotel B session. |
| Front-end rules | PASS | `Input` from `@hotelmind/ui` (no local primitive), component in `src/components/layout/`, no `components/` under `pages/`, MSW only. |

Post-design re-check: PASS (no new violations).

## Project Structure

### Documentation (this feature)

```text
specs/035-sidebar-menu-search/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── sidebar_search_ui.md   # UI contract (roles, labels, behavior, tokens)
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks output
```

### Source Code (repository root)

```text
packages/web/src/
├── components/layout/
│   ├── sidebar.tsx                  # MODIFIED: search state, renders SidebarSearch, filtered nav, empty state
│   ├── sidebar.spec.tsx             # MODIFIED: search scenarios (US1, US2, US4) + regression
│   ├── sidebar_navigation.ts        # NEW: buildNavigation (moved), normalizeSearchTerm, filterNavigation
│   ├── sidebar_navigation.spec.ts   # NEW: pure helper specs
│   ├── sidebar_search.tsx           # NEW: controlled search input (Search icon, Esc clears, primary-* tokens)
│   └── sidebar_search.spec.tsx      # NEW: component specs (US1 a11y, US2 Esc, US3 token classes)
├── mocks/auth/
│   ├── auth_rotas_fixture.ts        # NEW: representative RotaMenu[] menu fixture
│   └── auth_handlers.ts             # MODIFIED: login and /auth/me return the fixture instead of []
└── tests/navegacao/
    └── sidebar_busca.e2e.ts         # NEW: Playwright journey (US1 + US2)
```

**Structure Decision**: Option "Web front-end" only (`packages/web`). `packages/.contracts`, `packages/api`, `packages/admin` and `packages/ui` are untouched. The `AppSidebar` pattern in `packages/ui` is intentionally not adopted (see research.md R1).

## Design Notes (for implementers)

- **Placement** (FR-001): inside `<aside>`, after `<Separator />` and before `<nav>`, in a `shrink-0 px-2 py-3` wrapper so it stays fixed while `<nav>` scrolls. The `<nav>` uses `px-2 pb-2 pt-0` (no top padding) and the `<Separator />` has no margin, giving a 12px gap from the user block to the input and 12px from the input to the first resource.
- **State in `Sidebar`**: `query: string` (ephemeral), existing `openModule`, plus `collapsedWhileSearching: Set<string>` (or equivalent) so a module header click during a search toggles that module without clearing the term (FR-009). Reset `collapsedWhileSearching` whenever the term becomes empty. `openModule` is never changed by the search, so clearing restores the pre-search expansion (FR-011).
- **Expansion**: `isSearching = normalizeSearchTerm(query) !== ''`; `isExpanded = isSearching ? !collapsedWhileSearching.has(module) : openModule === module`. While searching, drop the `max-h-64` cap (e.g. `max-h-none`) so every matching resource is visible (edge case "many resources").
- **Empty state** (FR-010): when `isSearching` and the filtered list is empty, render `<p role="status">Nenhum item encontrado</p>` inside `<nav>` using `text-primary-foreground/70`.
- **Clear on navigate** (FR-013): every `NavLink` `onClick` calls `setQuery('')` and then `onClose()`.
- **Filter rules**: see [data-model.md](./data-model.md) and [contracts/sidebar_search_ui.md](./contracts/sidebar_search_ui.md).

## Complexity Tracking

No constitution violations; nothing to justify.
