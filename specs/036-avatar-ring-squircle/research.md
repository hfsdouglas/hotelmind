# Research: Avatar com anel e formato squircle

## R1. Ring color ("padrões de cores do HotelMind")

- **Decision**: `default` tone uses `--primary` (`border-primary`: #00468c light, #1a73d5 dark). `on_primary` tone uses `--brand-mark-on-primary` (`border-brand-mark-on-primary`: #85b4f0 in both themes).
- **Rationale**: The reference green is not a HotelMind brand color; `--success` is a semantic status color and would read as "online/OK". Primary is the brand color. On blue surfaces (web sidebar header `bg-primary-deeper`, `SidebarUserCard` `bg-sidebar-resource`) primary-on-blue has no contrast, and `--brand-mark-on-primary` is the existing brand role designed for marks on primary surfaces.
- **Contrast (SC-003, >= 3:1)**: #00468c on #ffffff (admin card, light) ~9.6:1; #1a73d5 on #1c1c1c (admin card, dark) ~3.6:1; #85b4f0 on #002148 / #001a3b (web header) and on #00112b (user card) > 7:1.
- **Alternatives considered**: `--success` (rejected: semantic misuse, deviates from "cores do HotelMind"); `--ring` (same value as primary but semantically the focus ring, would be confused with focus indicator); `--tertiary` gold (accent, not identity; low contrast on light card in dark mode is fine but brand intent is blue); new `--avatar-ring` token (unnecessary, existing tokens cover both surfaces).

## R2. Squircle shape and concentric corners

- **Decision**: Content `rounded-[9px]` (9 px); root `rounded-2xl` (Tailwind default 16 px = 9 + 3 px ring + 4 px gap). Superseded value: content `rounded-xl` (12 px) with ring 2 px + gap 2 px (see R7).
- **Rationale**: Keeps the existing outer radius token; the inner radius is derived (outer - ring - gap) since no radius token equals 9 px; concentric outer radius avoids visually uneven ring at corners. A true superellipse (SVG mask / `clip-path`) adds complexity without visible gain at 36-48 px.
- **Alternatives**: `clip-path` superellipse (rejected, complexity, hurts focus outlines); new radius token (rejected, not needed); keeping `rounded-xl` (12 px) on the content with the 4 px gap (rejected: corners no longer concentric).

## R3. Gap that shows the surface color

- **Decision**: Root uses `border-[3px]` (ring) + `p-1` (4 px gap) with no background; image and fallback are rounded individually (`rounded-[9px]`; the image also `overflow-hidden`). Root keeps `box-sizing: border-box`, so consumer sizes (`size-9`, `h-12 w-12` in the story, `size-[4.25rem]` / `size-[3.25rem]` in the web/admin sidebar headers) are total sizes.
- **Rationale**: A transparent padding automatically matches any surface (FR-003); `ring-offset` would need the surface color passed in per consumer.
- **Alternatives**: `ring-2 ring-offset-2 ring-offset-<surface>` (rejected: requires each consumer to know its background and grows outside the box, breaking layout); `outline` + `outline-offset` (rejected: outline corner radius support is fine in modern browsers but adds size outside the box).

## R4. Variant API

- **Decision**: `tone?: 'default' | 'on_primary'` via `cva` (`avatarVariants`), default `default`; root renders `data-slot="avatar"` and `data-tone={tone}`.
- **Rationale**: Explicit over implicit; `data-tone` gives tests an observable, style-independent hook (FR-008). snake_case value matches the repo naming convention for identifiers exposed to apps.

## R5. Testing strategy in `packages/ui`

- **Decision**: No unit spec for the primitive (rule in `packages/ui/CLAUDE.md`: no unit tests per primitive). Coverage comes from (a) updated stories exercised by the axe spec, (b) `sidebar_user_card.spec.tsx` (pattern), (c) web/admin sidebar specs and E2E specs.
- **Image object-fit**: `AvatarImage` gets `object-cover` so non-square photos are cropped, not stretched.

## R6. Sidebar header avatar size (square matching the info block)

- **Decision**: The web/admin sidebar header avatars get an explicit square size equal to the sum of the line heights of the adjacent info block: web `className="size-[4.25rem] shrink-0"` (68 px = name 20 px + role, hotel and "Sair", 3 x 16 px); admin `className="size-[3.25rem] shrink-0"` (52 px = name 20 px + role and "Sair", 2 x 16 px; no hotel line, Platform scope). Width always equals height (1x1); border-box, so the size includes the 3 px ring and 4 px gap (inner content: web 54 px, admin 38 px). The `Avatar` primitive keeps its `size-10` base, overridden at the call site via twMerge.
- **Rationale**: The header row height is `auto` (content-driven). With `size-auto self-stretch aspect-square`, the stretched height is not a definite size, so `aspect-ratio` does not resolve the width from it and the avatar does not render as a square. An explicit size avoids that dependency.
- **Trade-off**: The size is coupled to the number of lines in the info block. If a line is added or removed (or line heights change), the call-site size must be updated; each call site carries a comment saying so.
- **Alternatives**: `size-auto self-stretch aspect-square` (rejected: not square, see rationale); measuring the block at runtime (`ResizeObserver`) (rejected: runtime complexity for a static layout); CSS grid with a fixed row height (rejected: still requires the same explicit number).

## R7. Ring and gap proportions (follow-up: gap too small, avatar strictly 1x1)

- **Decision**: Ring 3 px (`border-[3px]`), gap 4 px (`p-1`), outer radius 16 px (`rounded-2xl`, unchanged), content radius 9 px (`rounded-[9px]`). Replaces ring 2 px / gap 2 px / content 12 px. Values are fixed in px for every size, not proportional. `SidebarUserCard` initials change from `text-sm` to `text-xs`.
- **Rationale**: The user reported the gap was too small and different from the model. In the reference image the gap is clearly wider than the ring: ring ~3.4% and gap ~6% of the avatar width. Scaled to the 68 px web sidebar avatar this gives ring ~2.3 px and gap ~4.1 px; rounded to ring 3 px (visible ring on all surfaces, keeps SC-003 contrast legible) and gap 4 px (larger than the ring, as in the reference).
- **Resulting inner content** (total - 14 px): web sidebar 68 -> 54 px; admin sidebar 52 -> 38 px; `SidebarUserCard` 36 -> 22 px; primitive default 40 -> 26 px.
- **Risk**: At 36 px the inner area (22 px) is small; `text-xs` initials keep two letters inside it. Flagged for a manual visual check (quickstart step 2); E2E not verified in this environment (Chromium does not start in WSL).
- **Alternatives**: Proportional ring/gap per size (rejected: keeps FR-007 fixed thickness and avoids sub-pixel borders at small sizes); keeping 2 px / 2 px (rejected by the user).
