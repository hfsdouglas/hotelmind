# Research: Hotel Theme on the Public FNRH Page

## R1. How the public use case reads the theme

- **Decision**: New narrow port `IHotelTemaRepository.find_by_hotel_id(hotel_id): Promise<HotelTema | null>` with Postgres and in-memory implementations, injected as optional 3rd constructor arg of `BuscarFnrhPublicaUseCase`.
- **Rationale**: ISP/DIP; reads one row by the unique `hotel_id`; avoids loading `tema` (data-URL logos, potentially large) in every `IHotelRepository.findById` caller (admin hotel routes, auth). Keeps the theme aggregate read separate from the settings DTO.
- **Alternatives**: (a) add `include: { tema: true }` to `PostgresHotelRepository.findById` – rejected, side effect on admin/auth callers and payload cost; (b) inject `HotelConfiguracaoRepository` – rejected, returns the full settings DTO (wifi password etc.) to a public flow, violates least exposure.

## R2. Applying colors at runtime

- **Decision**: Set CSS custom properties inline on `document.documentElement` while the page is mounted; remove on unmount.
- **Rationale**: Tailwind tokens resolve through `var(--primary)` etc. with `color-mix` opacity (hex compatible). Radix Select/Dialog content is portaled to `<body>`, so scoping variables to a page wrapper would leave overlays unthemed. Inline style on `<html>` beats both `:root` and `.dark` selectors, giving hotel precedence over dark mode without touching the theme context.
- **Alternatives**: wrapper `style` (portals unthemed); injecting a `<style>` tag (harder cleanup, same effect); altering ThemeContext (global coupling, persistence risk).

## R3. Foreground contrast

- **Decision**: WCAG 2.x relative luminance; choose `#ffffff` or `#0f172a` by higher contrast ratio.
- **Rationale**: Deterministic, testable, no dependency.

## R4. Logo variant and fallback

- **Decision**: `logo_principal` only; reuse `useCarregamentoImagem` to show the logo only once loaded, otherwise the current icon.
- **Rationale**: Hotel palette always supplies its own background; mirrors spec 033 print page behavior; avoids broken-image icons.

## R5. Colors "missing"

- **Decision**: `tema: null` when no theme row; when a row exists all colors are mandatory HEX (entity + DB defaults), applied as saved. Per-color fallback is a defensive guard in the web resolver.
- **Rationale**: Matches the settings live preview the manager sees; no heuristic on "default-looking" colors.
