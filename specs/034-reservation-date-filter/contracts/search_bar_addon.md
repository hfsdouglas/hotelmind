# Contract: ui `SearchBar` `addon` slot

File: `packages/ui/src/patterns/search_bar/search_bar.tsx`

```ts
export interface SearchBarProps {
  value?: string
  defaultValue?: string
  onSearch: (value: string) => void
  placeholder?: string
  addon?: ReactNode // NEW: rendered between the search input and the submit button
}
```

- Rendered inside the `<form>`, after the input wrapper and before the "Pesquisar" button, in a wrapper with `data-slot="search-bar-addon"`.
- When `addon` is undefined, the rendered DOM is unchanged.
- The addon's own controls (e.g. calendar buttons with `type="button"`) must not submit the form; pressing Enter in a text input inside the addon submits the form (calls `onSearch` with the current search text), which is acceptable.
- Generic: no domain text. Story `WithAddon` uses a neutral placeholder element (e.g. two `DatePicker`s labelled "Início"/"Fim") and must pass the axe spec.
