# Data Model: Sidebar Menu Search

No persisted data, no API, no change to `packages/.contracts`. All shapes below are web-internal view models derived from the existing contract `RotaMenu` (`packages/.contracts/src/rotas.ts`: `modulo`, `recurso`, `rota`, `icone?`, `ordem`), re-exported through `packages/web/src/types/auth.ts`.

## Source: `RotaMenu` (existing, unchanged)

Delivered in the login response / `/auth/me` as `session.rotas`, already scoped by the API to the user's hotel (`hotel_id` from the JWT) and access groups.

## `NavResource` (web view model, moved to `sidebar_navigation.ts`)

| Field | Type | Notes |
|---|---|---|
| `label` | string | `RotaMenu.recurso` |
| `href` | string | `RotaMenu.rota` |

## `NavEntry` (web view model, moved to `sidebar_navigation.ts`)

| Field | Type | Notes |
|---|---|---|
| `module` | string | `RotaMenu.modulo` |
| `icon` | ElementType | resolved via `ICON_MAP` (fallback `LayoutDashboard`) |
| `href?` | string | set only for direct links (module with a single resource on `/`) |
| `resources?` | NavResource[] | absent for direct links |
| `matchLabels` | string[] | NEW: extra labels searchable for the entry itself. For direct links, contains the collapsed resource label (e.g. "Dashboard"); empty otherwise |

`buildNavigation(rotas: RotaMenu[]): NavEntry[]` keeps its current behavior (sort by `ordem`, group by `modulo` in first-seen order, collapse single `/` resource into a direct link) and additionally fills `matchLabels`.

## Search term (ephemeral UI state)

- `query: string` in `Sidebar` (`useState`), never persisted, never sent anywhere.
- `normalizeSearchTerm(value: string): string` → `value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()`.
- Active search ⇔ `normalizeSearchTerm(query) !== ''`.

## Filter rules: `filterNavigation(entries: NavEntry[], query: string): NavEntry[]`

Pure; input order preserved; never adds entries (result ⊆ input, FR-015).

1. `term = normalizeSearchTerm(query)`; if `term === ''` return `entries` unchanged.
2. For each entry:
   - If `normalize(entry.module)` or any `normalize(matchLabels[i])` contains `term` → keep the entry unchanged (all resources).
   - Else if it has resources → keep `{ ...entry, resources: matching }` where `matching` = resources whose `normalize(label)` contains `term`; drop the entry if `matching` is empty.
   - Else (direct link without match) → drop.
3. Matching uses `String.prototype.includes` (literal; no RegExp).

## UI state transitions (Sidebar)

| From | Event | To |
|---|---|---|
| Idle (empty term) | type non-blank text | Searching: filtered list, all visible modules expanded, `openModule` untouched |
| Searching | header click on module M | M toggled in `collapsedWhileSearching`; term kept |
| Searching | term becomes blank (delete / native clear / Esc) | Idle: full menu, expansion = `openModule`; `collapsedWhileSearching` reset |
| Searching, no matches | — | "Nenhum item encontrado" (`role="status"`) |
| Any | click a `NavLink` | term cleared, navigate, `onClose()` |
| Searching | close sidebar without navigating | term kept (sidebar stays mounted) |
