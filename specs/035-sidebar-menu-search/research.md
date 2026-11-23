# Research: Sidebar Menu Search

## R1. Where to add the search: web `Sidebar` vs. `AppSidebar` pattern

- **Decision**: Add it to `packages/web/src/components/layout/sidebar.tsx`, the sidebar actually rendered by `pages/_layouts/app.tsx`.
- **Rationale**: The user pointed at the live web sidebar and asked for its colors. `AppSidebar` (`packages/ui/src/patterns/app_sidebar/`) is unused by web/admin and uses `sidebar-*` tokens; migrating the web shell to it is a separate, much larger change (layout, user card, theme toggle, logout, overlay behavior).
- **Alternatives considered**: Migrate web to `AppSidebar` (rejected: scope creep, visual regression risk); add search to both (rejected: admin out of scope).

## R2. Matching algorithm

- **Decision**: Normalize both term and labels with `NFD` + strip `\p{Diacritic}` + `toLowerCase()`; trim the term; literal `String.prototype.includes` (no RegExp, so special characters are literal). Match on module label and resource label.
- **Rationale**: Mirrors the proven `normalize`/`filter_item` behavior in `AppSidebar` (consistency across the product) and meets FR-005 and the special-characters edge case.
- **Alternatives considered**: Fuzzy search library (rejected: new dependency, unexpected results for short menus); importing `normalize` from `@hotelmind/ui` (rejected: not exported; exporting a helper from ui for one consumer is not justified now; can be promoted later if admin needs it).

## R3. Module vs. resource match semantics

- **Decision**: Module label match keeps the module with all resources; otherwise keep only matching resources; drop modules with none. Direct-link entries (single resource on `/`, collapsed by `buildNavigation` into `{ module, href }`) match on module label or the original resource label, so the helper keeps the resource label available for direct links (see data-model.md `matchLabels`).
- **Rationale**: Same semantics as `AppSidebar.filter_item`; satisfies US1 scenarios 2, 3 and 5.

## R4. Expansion while searching

- **Decision**: All visible modules with resources are expanded while the term is non-empty; a per-search "collapsed" set lets the user collapse one manually; `openModule` (accordion state) is untouched and restored on clear.
- **Rationale**: FR-008, FR-009, FR-011. Avoids mutating the accordion state, which would make "restore previous expansion" impossible.

## R5. Input primitive and styling

- **Decision**: Use `Input` from `@hotelmind/ui` with `type="search"`, wrapped with an absolutely positioned `Search` icon (`aria-hidden`). Override colors via `className`: `border-primary bg-primary-deeper text-primary-foreground placeholder:text-primary-foreground/60 focus-visible:ring-primary-foreground/70` (plus `pl-9`). Icon `text-primary-foreground/70`.
- **Rationale**: Front-end rules forbid local primitives; these are the exact tokens used by the sidebar header/active item, so hotel theme customization (primary color) and dark mode propagate automatically (FR-014).
- **Alternatives considered**: Raw `<input>` as in `AppSidebar` (rejected: rule says primitives come from `@hotelmind/ui`).

## R6. Clearing behavior

- **Decision**: Clear on: empty text, native search clear button, Esc keydown in the field (explicit handler, since native Esc clearing is browser-dependent and does not fire React `onChange` reliably in jsdom), and any `NavLink` click.
- **Rationale**: FR-011–FR-013; deterministic in tests.

## R7. E2E data

- **Decision**: Add `src/mocks/auth/auth_rotas_fixture.ts` with a representative `RotaMenu[]` (Geral/Dashboard on `/`; Reservas: Calendário `/reservas/calendario` + Orçamentos `/reservas/orcamentos`; Comercial: Parceiros `/comercial/parceiros`; Configurações: Hotel `/configuracoes/hotel`) and return it from the MSW login and `/auth/me` handlers (today they return `rotas: []`, so the E2E sidebar would be empty).
- **Rationale**: E2E runs on MSW (`VITE_E2E_MOCKS=true`); rotas come from the login response. Routes must point to existing pages so clicking a result navigates.
- **Risk**: Existing unit tests that assert the login payload (e.g. `rotas: []`) may need their expectation updated; the task requires running the specs that import `auth_handlers` responses.
