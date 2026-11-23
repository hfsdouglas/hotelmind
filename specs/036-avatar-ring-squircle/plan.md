# Implementation Plan: Avatar com anel e formato squircle

**Branch**: `036-avatar-ring-squircle` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/036-avatar-ring-squircle/spec.md`

## Summary

Restyle the shared `Avatar` primitive in `packages/ui` to the reference model:
content (image or initials) in a rounded square (`rounded-[9px]`, 9 px), a 4 px
transparent gap (`p-1`) and a 3 px outer ring (`border-[3px]`) with concentric
corners (`rounded-2xl`, 16 px = 9 + 3 + 4). Ring and gap are fixed in px at every
size (research R7). The ring color comes from existing HotelMind tokens through
an explicit `tone` prop (cva): `default` → `border-primary`, `on_primary` →
`border-brand-mark-on-primary`. The root exposes `data-slot="avatar"` and
`data-tone`. Consumers pick the tone: `SidebarUserCard` (ui) and web sidebar use
`on_primary`; admin sidebar uses `default`. No API, contract, token or data
changes.

## Technical Context

**Language/Version**: TypeScript (strict), React 18

**Primary Dependencies**: `@radix-ui/react-avatar`, `class-variance-authority` (already a ui dependency), Tailwind CSS with `@hotelmind/ui/tailwind.preset`, `cn`

**Storage**: N/A

**Testing**: Vitest + React Testing Library (consumer specs), axe a11y spec over every ui story (`packages/ui/src/tests/a11y.spec.tsx`), Playwright E2E in `web` and `admin` (MSW in browser via `VITE_E2E_MOCKS=true`)

**Target Platform**: Modern browsers (web and admin SPAs, Storybook)

**Project Type**: pnpm monorepo, front-end design system + two SPAs

**Performance Goals**: N/A (CSS-only change, no extra renders or requests)

**Constraints**: hex colors only and only existing tokens (`packages/ui/CLAUDE.md`); no new token unless added to `:root` and `.dark` (none needed); primitives stay generic (no domain text); `SidebarUserCard` size unchanged (36 px; inner area 22 px, initials `text-xs`); web/admin sidebar header avatars are 1x1 squares whose side equals the height of the adjacent info block, via an explicit size (web `size-[4.25rem] shrink-0` = 68 px; admin `size-[3.25rem] shrink-0` = 52 px; see research R6); ring contrast >= 3:1 against adjacent surface in both themes (SC-003)

**Scale/Scope**: 1 primitive + 1 story file, 3 consumers, 3 consumer specs, 2 E2E specs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Applies | Status |
|---|---|---|
| I. Contract-First | No shared API/data shape changes; the only "contract" is the ui component API, documented in `contracts/avatar_ui.md` and exported from `packages/ui/src/index.ts`. `packages/.contracts` untouched. | PASS |
| II. Clean Architecture | Presentational only; no domain/transport code. Primitive in `packages/ui`, consumers only choose a prop. | PASS |
| III. SOLID | Open/Closed: new appearance via a `tone` variant, not consumer-specific branches; consumers keep overriding size/fallback via `className`. | PASS |
| IV. Explicit over Implicit | Tone is an explicit prop with a documented default (`default`); variant observable via `data-tone`. No hardcoded colors. | PASS |
| V. Low Coupling | Apps depend on the public ui export only. | PASS |
| VI. Clean Code | snake_case files unchanged; tone values in a single cva map (no magic literals elsewhere). | PASS |
| VII. Testability | Behavior verified through consumer specs (`data-tone`, initials) and axe over stories; E2E per app story. | PASS |
| Multi-tenancy | No data access; initials come from the existing session (hotel_id from JWT on web). Existing sidebar specs already assert only the session's user/hotel. | PASS (N/A) |
| TDD | Tests-first ordering in tasks.md (stories/specs before primitive changes). | PASS |

Post-design re-check: PASS (no new tokens, no new packages, no contract changes).

## Project Structure

### Documentation (this feature)

```text
specs/036-avatar-ring-squircle/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── avatar_ui.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/ui/src/
├── components/avatar/
│   ├── avatar.tsx                 # MODIFY: squircle + gap + ring, tone variant, data attrs
│   └── avatar.stories.tsx         # MODIFY: WithImage, Fallback, SingleInitial, Sizes, OnPrimary, NonSquareImage
├── patterns/sidebar_user_card/
│   ├── sidebar_user_card.tsx      # MODIFY: tone="on_primary"
│   └── sidebar_user_card.spec.tsx # MODIFY: assert avatar tone + initials
├── tests/a11y.spec.tsx            # unchanged; runs over new stories
└── index.ts                       # MODIFY: export avatarVariants + AvatarProps types

packages/web/src/
├── components/layout/
│   ├── sidebar.tsx                # MODIFY: tone="on_primary"; avatar `size-[4.25rem] shrink-0` (68 px), aside `w-80`
│   └── sidebar.spec.tsx           # MODIFY: assert avatar tone + initials
└── tests/navegacao/sidebar_avatar.e2e.ts   # NEW (US2)

packages/admin/src/
├── components/layout/
│   ├── sidebar.tsx                # MODIFY: explicit tone="default"; avatar `size-[3.25rem] shrink-0` (52 px), aside `w-80`
│   └── sidebar.spec.tsx           # MODIFY: assert avatar tone + initials
└── tests/layout/sidebar_avatar.e2e.ts      # NEW (US3)
```

**Structure Decision**: The primitive change lives in `packages/ui` (front-end rule: primitives only in ui). Apps only pass the tone prop; no new app components are needed, so no `src/components/<domain>/` additions.

## Complexity Tracking

No violations.
