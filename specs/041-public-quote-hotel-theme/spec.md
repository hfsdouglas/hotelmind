# Feature Specification: Hotel Theme on the Public Quote Page

**Feature Branch**: `041-public-quote-hotel-theme`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "adaptar o tema (cores definidas na configuração do hotel + logo) na página publica de orçamentos. O fallback (quando logo/cores não existir), utilizar o default do sistema (padrão atual)."

## Scope

- **Surface**: the public quote page `/orcamento/:token` (no login), opened by the hotel's prospective guest from a shared link.
- **Scope type**: Hotel scope (tenant data). The theme shown is always the theme of the hotel that owns the quote. No Platform (admin) surface is involved.
- **Source of truth**: the hotel's visual identity saved in Hotel Settings > Identidade Visual (spec 028): main logo and the 7 palette colors.
- **Out of scope**: dark logo (`logo_escuro`), favicon, browser tab title, editing the theme, theming other public pages (`/fnrh/:token`), theming the authenticated app, theming the "Reservar Agora" information dialog (it keeps the system default).

## Actors

- **Guest / prospect (anonymous)**: opens the public quote link; read-only.
- **Hotel staff (indirect)**: configures the theme in Hotel Settings beforehand; not an actor on this page.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Guest sees the quote in the hotel's colors (Priority: P1)

A guest opens a quote link from a hotel that has configured its visual identity. The page (background, cards, header, footer, highlighted values, primary button and links) uses that hotel's palette instead of the generic system colors, so the proposal feels like it comes from the hotel.

**Why this priority**: It is the core of the request and the most visible brand signal; the logo (US2) and fallback (US3) build on the same data delivery.

**Independent Test**: Seed a hotel with a theme (e.g. primary `#7c3aed`, background `#fff7ed`) and a quote; open `/orcamento/<token>` and verify the primary button, total value and page background render in the configured colors.

**Acceptance Scenarios**:

1. **Given** hotel A has a saved theme with `cor_primaria = #7c3aed`, **When** the guest opens a quote of hotel A, **Then** the "Reservar Agora" button background, the total value, the section icons and the contact links use `#7c3aed`.
2. **Given** hotel A's theme has `cor_fundo = #fff7ed` and `cor_superficie = #ffffff`, **When** the guest opens the quote, **Then** the page background is `#fff7ed` and the cards, header and footer surfaces are `#ffffff`.
3. **Given** hotel A's theme has `cor_texto_principal` and `cor_texto_secundario` set, **When** the guest opens the quote, **Then** headings/values use the main text color and labels/helper text use the secondary text color.
4. **Given** hotel A's theme has `cor_destaque = #f59e0b`, **When** the guest opens the quote, **Then** the "Proposta Especial" eyebrow and the coupon tag use `#f59e0b`.
5. **Given** hotel A's theme has `cor_secundaria = #64748b`, **When** the guest opens the quote, **Then** card, header, footer and separator borders use that color (with reduced opacity).
6. **Given** a primary color that is dark (e.g. `#1e3a8a`) or light (e.g. `#fde047`), **When** the page renders the primary button, **Then** the button text is light on dark primaries and dark on light primaries so the label stays readable.
7. **Given** hotel A (theme primary `#7c3aed`) and hotel B (theme primary `#059669`) each have a quote, **When** the guest opens hotel A's token, **Then** the response and page contain only hotel A's theme and never hotel B's (cross-hotel isolation).
8. **Given** the guest's browser previously stored the system "dark" preference, **When** the guest opens a themed quote, **Then** the page still renders with the hotel's palette (the hotel theme takes precedence over the light/dark preference on this page).

---

### User Story 2 - Guest sees the hotel's logo (Priority: P2)

A guest opens a quote link from a hotel that uploaded a main logo. The header and the footer show the hotel's logo in place of the generic hotel icon.

**Why this priority**: Strong brand signal, but the page is already usable and branded by name/colors without it.

**Independent Test**: Seed a hotel whose theme has `logo_principal` set to a valid image; open the quote and verify the header and footer show an image with accessible name equal to the hotel's display name, and that the generic hotel icon is not shown.

**Acceptance Scenarios**:

1. **Given** hotel A's theme has a main logo, **When** the guest opens the quote, **Then** the header and the footer display that logo as an image whose alternative text is the hotel's display name (`nome_fantasia` or `nome_hotel`).
2. **Given** hotel A's theme has a main logo and a dark logo, **When** the guest opens the quote, **Then** only the main logo is used.
3. **Given** hotel A's main logo fails to load (broken/corrupted image), **When** the page detects the failure, **Then** the header and footer show the default hotel icon instead and no broken-image placeholder remains visible.

---

### User Story 3 - Fallback to the system default (Priority: P2)

A guest opens a quote link from a hotel that never configured a theme or has no logo. The page looks exactly as it does today (system default colors and the generic hotel icon), with no broken or empty areas.

**Why this priority**: Guarantees no regression for hotels without a configured visual identity, which is the current state for most hotels.

**Independent Test**: Seed a hotel without a theme record and a quote; open the quote and verify the page uses the system default primary color and shows the default hotel icon in header and footer, identical to the current page.

**Acceptance Scenarios**:

1. **Given** hotel A has no saved theme, **When** the guest opens a quote of hotel A, **Then** the API returns `tema: null` and the page renders with the current system default palette and the default hotel icon (no visual change from today).
2. **Given** hotel A has a saved theme without a main logo (null or blank), **When** the guest opens the quote, **Then** the page uses the hotel's colors and shows the default hotel icon in header and footer.
3. **Given** a stored color value that is not a valid HEX color (legacy or corrupted data), **When** the page renders, **Then** that single color falls back to its system default while the other valid colors are still applied.
4. **Given** the quote token does not exist, **When** the guest opens the link, **Then** the existing "Proposta não encontrada" page is shown with the system default appearance (404 from the API, unchanged).
5. **Given** the quote is still loading, **When** the loading indicator is displayed, **Then** it uses the system default appearance (the theme is only known after the quote loads).

---

### Edge Cases

- Theme record exists but the hotel only saved colors equal to the theme defaults: the saved values are applied as configured (a saved theme is always treated as the hotel's choice).
- Logo is present but whitespace-only: treated as no logo (default icon).
- Logo is a very large data URI: still rendered; constrained to the header/footer slot size without distorting the aspect ratio.
- Three-digit HEX colors (`#abc`) are valid and applied.
- Converted quote (`status = convertido`): theme still applied; the bottom action bar remains hidden as today.
- Quote of a hotel whose theme is changed after the link was shared: the next page load shows the current theme (no snapshot).
- Unknown/expired token: 404, no theme data leaked.
- The public response never exposes theme internals (`id`, `hotel_id`, timestamps), the dark logo or the favicon.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The public quote response MUST include a `tema` field that is either `null` (hotel has no saved theme) or an object with the hotel's main logo (`logo_principal`, nullable) and the 7 palette colors (`cor_primaria`, `cor_secundaria`, `cor_fundo`, `cor_superficie`, `cor_texto_principal`, `cor_texto_secundario`, `cor_destaque`).
- **FR-002**: The `tema` returned MUST belong to the hotel that owns the quote identified by the token (resolved through the quote's `hotel_id`); the endpoint stays unauthenticated and MUST NOT accept a hotel identifier from the request.
- **FR-003**: The public response MUST NOT expose the theme's `id`, `hotel_id`, timestamps, `logo_escuro` or `favicon`.
- **FR-004**: When `tema` is present, the public page MUST apply the colors to the page as follows: primary → primary actions, highlighted values, section icons, links, focus ring; background → page background; surface → cards, header, footer and bottom action bar; main text → headings and values; secondary text → labels and helper text; accent → "Proposta Especial" eyebrow and coupon tag; secondary → borders and separators.
- **FR-005**: The text color on primary-colored elements MUST be chosen automatically for contrast (light text on dark primaries, dark text on light primaries).
- **FR-006**: Each color MUST be applied only if it is a valid HEX color (`#RGB` or `#RRGGBB`); an invalid color MUST fall back individually to the system default token.
- **FR-007**: When `tema` is `null`, the page MUST render with the current system default palette and look identical to the current page.
- **FR-008**: When `tema.logo_principal` is a non-blank value, the header and footer MUST display it as an image with alternative text equal to the hotel display name; otherwise they MUST show the current default hotel icon.
- **FR-009**: If the logo image fails to load, the header and footer MUST switch to the default hotel icon.
- **FR-010**: The hotel theme MUST be scoped to the public quote page only: it MUST NOT change the global light/dark preference or the colors of the authenticated app, and it MUST take precedence over the stored light/dark preference while the page is shown.
- **FR-011**: Loading and not-found states MUST keep the system default appearance.
- **FR-012**: Unknown token behaviour MUST remain unchanged (HTTP 404 with `message`).

### Key Entities

- **Public quote theme (`OrcamentoPublicoTema`)**: read-only projection of the hotel's visual identity for anonymous viewers: main logo (nullable) and 7 HEX colors. Derived from the hotel theme (`HotelTema`, 1:0..1 with Hotel). No new persistence.
- **Public quote view (`OrcamentoPublicoVisualizacao`)**: existing public projection of a quote; gains `tema: OrcamentoPublicoTema | null`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of public quotes of hotels with a saved theme display the hotel's primary color on the main action and its background color on the page.
- **SC-002**: 100% of public quotes of hotels with a valid main logo display the logo in header and footer; 0 broken-image placeholders are visible when a logo fails to load.
- **SC-003**: For hotels without a theme, the public page is visually unchanged from the current version (all existing public page tests keep passing without modification of their assertions).
- **SC-004**: 0 cases where a quote shows another hotel's logo or colors (verified by a cross-hotel isolation test).
- **SC-005**: The primary button label meets a minimum 4.5:1 contrast ratio against the primary color for the tested dark and light primaries.

## Assumptions

- **Which logo**: `logo_principal` only; `logo_escuro` and favicon are out of scope (the page uses a light-style surface by default).
- **Fallback triggers**: no theme record → `tema: null` → full system default; null/blank logo or failed image load → default `Hotel` icon (current behaviour); invalid individual color → that color's system default.
- **Saved defaults count as configured**: if a theme record exists, all its colors are applied even when they equal the database defaults (e.g. `#1e40af`). Distinguishing "untouched defaults" would require extra persisted state and is not requested.
- **Light/dark**: when a theme is present the page uses the hotel palette regardless of the stored light/dark preference; when absent the page behaves as today.
- **Dialog**: the "Reservar Agora" information dialog keeps the system default appearance (rendered outside the page container); theming it is out of scope.
- **No new storage or migration**: the theme already exists (spec 028); this feature only exposes and applies it.
- **No caching/snapshot**: the page reflects the theme current at load time.
- **Working tree**: uncommitted changes from spec 039 exist in the affected files; this feature edits them additively.
