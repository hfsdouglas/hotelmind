# UI Contract: Sidebar Menu Search (web)

No HTTP or `packages/.contracts` contract is added or changed. This document fixes the observable UI contract that tests assert.

## `SidebarSearch` (`packages/web/src/components/layout/sidebar_search.tsx`)

```ts
interface SidebarSearchProps {
  value: string
  onChange: (value: string) => void
  onClear: () => void
}
```

| Aspect | Contract |
|---|---|
| Element | `Input` from `@hotelmind/ui`, `type="search"` (role `searchbox`) |
| Accessible name | `aria-label="Filtrar menu"` |
| Placeholder | `Buscar no menu` |
| Icon | lucide `Search`, `aria-hidden="true"`, `text-primary-foreground/70`, absolutely positioned left |
| Submit | none: no button, no form, Enter does nothing |
| Typing | calls `onChange(event.target.value)` on every change |
| Esc | `keydown` Escape calls `onClear()` (and does not propagate to close the sidebar) |
| Colors | `border-primary bg-primary-deeper text-primary-foreground placeholder:text-primary-foreground/60`, focus ring in `primary-foreground` tone; no hardcoded colors |

## `Sidebar` (`packages/web/src/components/layout/sidebar.tsx`) observable behavior

| Aspect | Contract |
|---|---|
| Position | searchbox rendered after the header/separator and before `<nav>`, outside the scrollable nav |
| Filtering | per keystroke via `filterNavigation`; see data-model.md |
| Expansion | while searching every visible module with resources shows its resource links |
| Empty state | `role="status"` with text `Nenhum item encontrado` only when term is non-blank and no item matches |
| Clear | blank term restores full menu and previous expansion; Esc clears; any `NavLink` click clears the term then calls `onClose` |
| Network | no request is issued by searching |
| Tenancy | only items from `session.rotas` can ever be rendered |
