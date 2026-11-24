# Feature Specification: Hotel Theme on the Public FNRH Page

**Feature Branch**: `040-fnrh-public-theme`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "adaptar o tema (cores definidas na configuração do hotel + logo) na página publica de preenchimento das FNRH. O fallback (quando logo/cores não existir), utilizar o default do sistema (padrão atual)."

**Scope**: Hotel scope (tenant data). The page is public (no login); the hotel is resolved exclusively from the FNRH link token. No Platform-admin surface is involved.

## Actors

- **Guest (anonymous)**: opens the FNRH link `/fnrh/:token` received from the hotel and fills in the registration forms. Has no account and no JWT.
- **Hotel manager (authenticated, Hotel scope)**: configures the hotel's visual identity (logo and color palette) in the existing hotel settings screen (spec 028). Not changed by this feature; it is the source of the theme.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Guest sees the hotel's brand colors and logo (Priority: P1)

A guest opens the FNRH link of a hotel that has configured its visual identity. The public page shows the hotel's logo in the header and uses the hotel's palette (primary, secondary, background, surface, main text, secondary text and highlight colors) for the page, so the guest recognises the hotel and trusts the form.

**Why this priority**: This is the whole value of the request: branded, trustworthy guest-facing page.

**Independent Test**: Configure a theme (custom colors + logo) for a hotel, generate an FNRH link for one of its reservations, open the link anonymously and verify the logo is displayed and the page colors match the configured palette.

**Acceptance Scenarios**:

1. **Given** hotel A has a saved theme with `cor_primaria = #7c3aed`, `cor_fundo = #fdf4ff` and a main logo, and a reservation of hotel A has an active FNRH link, **When** the guest opens `/fnrh/:token`, **Then** the header shows the hotel's logo (with the hotel name as accessible text and still visible next to it) and primary-colored elements (buttons, primary badge, focus ring, icons) use `#7c3aed` and the page background uses `#fdf4ff`.
2. **Given** the same page, **When** the guest opens dropdowns (e.g. document type, nationality) or dialogs from the page, **Then** those overlays use the same hotel palette. Toast notifications keep their semantic status colors (FR-014).
3. **Given** a primary color that is dark (e.g. `#1e1b4b`), **When** a primary button is rendered, **Then** its label is light; **Given** a light primary color (e.g. `#fde047`), **Then** its label is dark, so the label is always readable.
4. **Given** the guest's device preference stored for the application is dark mode, **When** the page renders for a hotel with a theme, **Then** the hotel palette is used (the hotel colors take precedence over the light/dark preference on this page).
5. **Given** the guest leaves the public FNRH page (navigates to another route of the same application in the same tab), **Then** the hotel palette is no longer applied and the system default theme is back.

---

### User Story 2 - Fallback to the system default theme (Priority: P1)

A guest opens the FNRH link of a hotel that has never configured a visual identity, or whose logo is missing or broken. The page looks exactly as it does today (system default colors, generic hotel icon in the header), with no broken image and no empty color.

**Why this priority**: Required by the request; most hotels may not have a theme yet and the page must never degrade.

**Independent Test**: Open an FNRH link of a hotel without a saved theme and compare it with the current page: same colors, same header icon, hotel name shown.

**Acceptance Scenarios**:

1. **Given** hotel B has no saved theme, **When** the guest opens a valid FNRH link of hotel B, **Then** the page uses the system default palette and the header shows the default hotel icon and the hotel name (current behavior), and it follows the existing light/dark preference as today.
2. **Given** hotel C has a saved theme with custom colors but no main logo (empty or blank), **When** the guest opens the link, **Then** the hotel colors are applied and the header shows the default hotel icon (tinted with the hotel primary color) plus the hotel name.
3. **Given** hotel D has a saved theme whose main logo cannot be loaded (broken URL or invalid image data), **When** the page renders, **Then** the default hotel icon is shown instead of a broken image, and the hotel name stays visible.
4. **Given** a theme value for one color is missing or not a valid HEX color (defensive case), **When** the page renders, **Then** only that color falls back to the system default and the other configured colors are still applied.
5. **Given** the page is still loading the link data, or the link is invalid/expired (current 404 "link inválido" state), **When** the page renders, **Then** the system default theme is used (no hotel theme is known yet / exposed).

---

### User Story 3 - Theme exposure is restricted to the token's hotel (Priority: P1)

The public link data returns only the minimum theme information of the single hotel that owns the reservation behind the token, and nothing else about the hotel's configuration or other hotels.

**Why this priority**: Strict multi-tenancy and least exposure on an unauthenticated endpoint; a leak is a critical security bug.

**Independent Test**: With two hotels having different themes, request the public link data with a token of each and verify each response contains only that hotel's theme fields, and the response never contains theme identifiers, hotel id, timestamps, dark logo or favicon.

**Acceptance Scenarios**:

1. **Given** hotel A (primary `#7c3aed`) and hotel B (primary `#16a34a`) both have themes, and token TA belongs to a reservation of hotel A, **When** the public link data is requested with TA, **Then** the theme returned has primary `#7c3aed` and no value from hotel B.
2. **Given** any valid token, **When** the public link data is requested, **Then** the theme object contains exactly: main logo, primary, secondary, background, surface, main text, secondary text and highlight colors, and no other theme or hotel configuration field.
3. **Given** an invalid, inactive or expired token, **When** the public link data is requested, **Then** the response is the existing 404 with the invalid-link message and no theme information.
4. **Given** a valid token of a hotel without a theme, **When** the public link data is requested, **Then** the theme value is explicitly empty (`null`) and the rest of the response is unchanged.

---

### Edge Cases

- Hotel has a theme row but saved settings without touching colors: the colors saved by the settings form are applied as-is (they are what the manager saw in the settings live preview). See Assumptions.
- Logo is a very large embedded image: it is constrained to the header height (max ~40 px tall, max ~160 px wide, aspect ratio preserved); page layout does not shift.
- Logo string is only whitespace: treated as no logo.
- Hotel theme changes while the guest has the page open: the new theme appears on the next page load (no live push).
- Hotel record cannot be found for the reservation (data inconsistency): current behavior is kept (hotel name "Hotel") and the theme is `null` (system default).
- Semantic status colors (filled/in-progress/pending badges in emerald/sky/amber, destructive errors) are NOT replaced by the hotel palette, so status meaning stays consistent.
- Delete with dependents (409) is not applicable: this feature has no create/update/delete operation.
- The existing rate limit (60 requests/min) and error statuses of the public endpoints are unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The public FNRH link data (`GET /reservas/publico/:token`) MUST include a `tema` field containing the visual identity of the hotel that owns the reservation resolved from the token, or `null` when that hotel has no saved theme.
- **FR-002**: The `tema` field MUST contain only: `logo_principal` (string or `null`), `cor_primaria`, `cor_secundaria`, `cor_fundo`, `cor_superficie`, `cor_texto_principal`, `cor_texto_secundario`, `cor_destaque` (HEX strings). It MUST NOT contain the theme id, hotel id, timestamps, `logo_escuro`, `favicon` or any other hotel configuration data.
- **FR-003**: The hotel used to read the theme MUST be the reservation's own hotel resolved from the token; no request parameter, header or body can select or influence the hotel.
- **FR-004**: A main logo that is empty or whitespace-only MUST be returned as `null`.
- **FR-005**: For invalid, inactive or expired tokens, the endpoint MUST keep returning 404 with the existing message and no theme data. All other existing fields, statuses and the rate limit stay unchanged.
- **FR-006**: When `tema` is not `null`, the public FNRH page MUST apply the hotel palette to the page and to every overlay it opens (select dropdowns, dialogs; toasts keep their status colors) using this mapping onto the design system's semantic tokens:
  - `cor_primaria` → primary, ring (focus), primary text accents;
  - `cor_secundaria` → secondary;
  - `cor_fundo` → page background;
  - `cor_superficie` → cards, popovers, muted surfaces;
  - `cor_texto_principal` → foreground text (page, cards, popovers);
  - `cor_texto_secundario` → muted/secondary text;
  - `cor_destaque` → accent.
- **FR-007**: The foreground color used on top of `cor_primaria`, `cor_secundaria` and `cor_destaque` MUST be computed automatically as either light (`#ffffff`) or dark (`#0f172a`), choosing whichever has the higher contrast ratio against that background.
- **FR-008**: Each color MUST fall back individually to the system default token value when it is missing or not a valid HEX color (`#RGB` or `#RRGGBB`).
- **FR-009**: When `tema` is `null`, while the data is loading, or when the link is invalid, the page MUST render with the system default theme exactly as today (including the existing light/dark behavior).
- **FR-010**: When `tema` is not `null`, the hotel palette MUST take precedence over the stored light/dark preference while the public FNRH page is displayed.
- **FR-011**: The hotel palette MUST be applied only while the public FNRH page is mounted; on leaving the page it MUST be fully removed, and it MUST NOT be persisted (no change to the stored light/dark preference).
- **FR-012**: When `tema.logo_principal` is present and loads successfully, the header MUST show the logo (alt text = hotel name) in place of the default hotel icon, constrained to the header size, with the hotel name still displayed as the page heading.
- **FR-013**: When the logo is absent or fails to load, the header MUST show the default hotel icon (current markup) and the hotel name; no broken-image placeholder may be visible.
- **FR-014**: Semantic status colors (success/info/warning/destructive and the existing emerald/sky/amber status styles) MUST NOT be overridden by the hotel palette.

### Key Entities

- **Public FNRH view** (`FnrhPublicaView`): existing read model of the public link; gains `tema`.
- **Public hotel theme** (`FnrhTemaPublico`): minimal, read-only projection of the hotel's saved theme (spec 028 `HotelTema`) containing the main logo and the seven palette colors. Owned by the hotel (scoped by the reservation's `hotel_id`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of FNRH links of hotels with a saved theme render the hotel logo and palette on first load.
- **SC-002**: 100% of FNRH links of hotels without a theme render identically to the current page (no visual regression in the existing page tests/E2E).
- **SC-003**: 0 broken-image placeholders shown when a logo is missing or invalid.
- **SC-004**: Text on primary/secondary/highlight-colored elements always uses the better-contrast option of light or dark (verified for at least one dark and one light primary color).
- **SC-005**: Cross-hotel test: 0 occurrences of another hotel's theme values or of non-whitelisted theme/hotel fields in the public response.
- **SC-006**: After leaving the page, 0 hotel palette values remain applied to the application.

## Assumptions

- Repository for the theme read: the existing hotel repository read by id (already used by the public use case for the hotel name) is extended to load the hotel's theme, since the hotel entity already models an optional theme. No new endpoint.
- "Colors do not exist" means the hotel has no saved theme: once a theme is saved, all seven colors are mandatory and HEX-validated (spec 028), so they are applied as saved, even when they equal the settings form's initial palette (`#1e40af`...). This matches what the manager sees in the settings live preview. Per-color fallback (FR-008) is defensive only.
- Logo: the main logo (`logo_principal`) is used; the dark logo and favicon are out of scope, because a hotel palette always defines its own background (`cor_fundo`) and the request covers only colors + logo.
- Dark mode: with a hotel theme, the hotel palette wins over the device/app light-dark preference on this page (the palette is a complete light/dark-agnostic set of background, surface and text colors). Without a theme, current behavior is kept.
- Logo fallback on the public page mirrors the print page (spec 033): logo if it loads, otherwise the default icon; the hotel name is always shown as the heading.
- The theme is delivered in the same public link response (no extra request); the logo is the stored value (URL or embedded image data) returned as-is.
- No change to the hotel settings screen, the authenticated app theme, or the admin package.
- Contrast foreground colors `#ffffff` / `#0f172a` are sensible defaults aligned with the existing palette.
