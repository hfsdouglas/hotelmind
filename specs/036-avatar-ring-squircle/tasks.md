---
description: "Task list for 036-avatar-ring-squircle"
---

# Tasks: Avatar com anel e formato squircle

**Input**: Design documents from `/specs/036-avatar-ring-squircle/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/avatar_ui.md, quickstart.md

**Tests**: TDD is mandatory (root `CLAUDE.md`). In every story the test tasks come first and must fail (Red) before the production task runs.

**Ownership**: **[TEST]** tasks go to `qa-tester`; **[PROD]** tasks go to `fullstack-specialist`.

**Out of pipeline (N/A)**: this feature is presentational only. `packages/.contracts`, `packages/api`, MSW handlers, the data model and `tokens.css` are not touched (see plan.md, Constitution Check). The ui component contract is `contracts/avatar_ui.md`.

## Format: `[ID] [P?] [Story] [TEST|PROD] Description`

---

## Phase 1: Setup

- [X] T001 [PROD] Check the prerequisites (no file edits): `class-variance-authority` is a dependency in `packages/ui/package.json`, and the colors `primary` and `brand.mark-on-primary` exist in `packages/ui/tailwind.preset.ts` and in both `:root` and `.dark` of `packages/ui/src/styles/tokens.css`. If either is missing, stop and report it. Do not add a new token.

---

## Phase 2: Foundational (ui component API, the "contract" step)

**Purpose**: Expose the public API (`tone` prop, `data-slot`, `data-tone`, types) first. Consumer specs then compile and fail on their assertions, not on imports or types.

- [X] T002 [PROD] In `packages/ui/src/components/avatar/avatar.tsx`, add and export `type AvatarTone = 'default' | 'on_primary'`, `interface AvatarProps extends React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> { tone?: AvatarTone }`, and an `avatarVariants` cva with a `tone` variant (`default` → `border-primary`, `on_primary` → `border-brand-mark-on-primary`) and `defaultVariants: { tone: 'default' }`. `Avatar` takes `tone`, does not forward it to Radix, and renders `data-slot="avatar"` and `data-tone={tone ?? 'default'}`. Leave the shape classes as they are; T005 changes them.
- [X] T003 [PROD] In `packages/ui/src/index.ts` (line 14), export `avatarVariants` alongside `Avatar, AvatarFallback, AvatarImage`, and add `export type { AvatarProps, AvatarTone } from './components/avatar/avatar'`.

**Checkpoint**: `pnpm --filter @hotelmind/ui typecheck` passes.

---

## Phase 3: User Story 1 - New avatar look in the design system (Priority: P1) MVP

**Goal**: The Avatar primitive shows its content as a squircle, with a 2 px transparent gap and a 2 px concentric ring in brand blue. It has two tones: `default` and `on_primary` (FR-001..FR-008, FR-012, FR-013).

**Independent Test**: In Storybook, the Components/Avatar stories match the reference shape in brand colors in both light and dark themes. `packages/ui/src/tests/a11y.spec.tsx` passes over them. Per `packages/ui/CLAUDE.md`, primitives get no unit spec, so stories + axe are the test surface. US1 has no E2E because ui has no Playwright setup. US2 and US3 E2E cover the rendered result.

### Tests for User Story 1 (write first)

- [ ] T004 [US1] [TEST] Rewrite `packages/ui/src/components/avatar/avatar.stories.tsx` (title `Components/Avatar`) with these stories:
  - `WithImage`: inline SVG data-URI image, `alt="Maria Silva"`. No network URLs.
  - `Fallback`: broken `src="/imagem-inexistente.png"`, initials `MS`.
  - `SingleInitial`: fallback `M`.
  - `Sizes`: `className="size-9"`, default size, and `className="h-12 w-12"`.
  - `OnPrimary`: a wrapper `div className="bg-primary-deeper p-4"` around `<Avatar tone="on_primary">`, with a fallback using `className="bg-primary-foreground/20 text-primary-foreground"`.
  - `NonSquareImage`: wide inline SVG data URI, `alt="Foto panorâmica"`.

  Then run `pnpm --filter @hotelmind/ui exec vitest run src/tests/a11y.spec.tsx`. It must stay green.

### Implementation for User Story 1

- [X] T005 [US1] [PROD] In `packages/ui/src/components/avatar/avatar.tsx`, apply the visual contract from `specs/036-avatar-ring-squircle/contracts/avatar_ui.md`:
  - Root base classes: `relative flex size-10 shrink-0 rounded-2xl border-2 p-0.5`, plus the tone border color from `avatarVariants`. Remove `rounded-full` and `overflow-hidden` from the root and give it no background.
  - `AvatarImage`: `aspect-square h-full w-full overflow-hidden rounded-xl object-cover`.
  - `AvatarFallback`: `flex h-full w-full items-center justify-center rounded-xl bg-muted text-sm font-medium` (no `rounded-full`).

  The ring (2 px) and the gap (2 px) stay fixed at every size. Consumer `className` sizes remain total sizes. Use token colors only.
- [X] T006 [US1] [PROD] Run `pnpm --filter @hotelmind/ui exec vitest run src/tests/a11y.spec.tsx` and `pnpm --filter @hotelmind/ui typecheck`. Both must pass.

**Checkpoint**: US1 can be shown on its own in Storybook (theme toolbar for light/dark). At this point all three consumers already show the new shape with the `default` tone.

---

## Phase 4: User Story 2 - New avatar in the web sidebar (Priority: P2)

**Goal**: The web sidebar header avatar (48 px) uses `tone="on_primary"` over `bg-primary-deeper` (FR-009).

**Independent Test**: Log in to web and open the menu. The session user's initials show in a squircle with a visible light-blue ring. Name, role and hotel are unchanged.

### Tests for User Story 2 (write first)

- [ ] T007 [P] [US2] [TEST] In `packages/web/src/components/layout/sidebar.spec.tsx`:
  - Add the test "shows the session user's initials in an on_primary avatar". With `make_session(rotas_hotel_a)` (user `Operador Teste`, hotel `Hotel Luxo`), assert that `screen.getByText('OT').closest('[data-slot="avatar"]')` has `data-tone="on_primary"`.
  - Add a cross-hotel isolation test. Give `make_session` optional `user`/`hotel` overrides, render with user `Outra Pessoa` and hotel `h2` / `Hotel Mar Azul`, and assert that `OP` and `Hotel Mar Azul` are shown while `OT` and `Hotel Luxo` are absent.

  The tone assertion fails until T009.
- [ ] T008 [P] [US2] [TEST] Create `packages/web/src/tests/navegacao/sidebar_avatar.e2e.ts`, following the pattern of `packages/web/src/tests/navegacao/sidebar_busca.e2e.ts`. Call `login_as_staff(page)`, then click the button `Menu`. Locate `page.locator('[data-slot="avatar"]').filter({ hasText: 'TU' })` (the MSW user is `Test User`) and assert:
  - it is visible and has `data-tone="on_primary"`;
  - its CSS `border-top-width` is `2px` and `border-top-left-radius` is `16px`;
  - its `border-top-color` is not `rgba(0, 0, 0, 0)`.

### Implementation for User Story 2

- [X] T009 [US2] [PROD] In `packages/web/src/components/layout/sidebar.tsx` (lines ~107-111), pass `tone="on_primary"` to `<Avatar className="h-12 w-12 shrink-0">`. Keep the fallback classes and the initials logic. Run `pnpm --filter web exec vitest run src/components/layout/sidebar.spec.tsx` and `pnpm --filter web exec playwright test src/tests/navegacao/sidebar_avatar.e2e.ts`.

**Checkpoint**: US2 green.

---

## Phase 5: User Story 3 - New avatar in admin and in the user card (Priority: P3)

**Goal**: `SidebarUserCard` uses `tone="on_primary"` (FR-011). The admin sidebar uses an explicit `tone="default"` (FR-010).

**Independent Test**: Log in to admin and open the menu. The avatar `AT` shows as a squircle with a primary-blue ring on the card background. The SidebarUserCard story shows a light-blue ring, and the account menu still opens.

### Tests for User Story 3 (write first)

- [ ] T010 [P] [US3] [TEST] In `packages/ui/src/patterns/sidebar_user_card/sidebar_user_card.spec.tsx`, add the test "renders the avatar with the on_primary ring tone". Call `renderCard()` and assert that `screen.getByText('MS').closest('[data-slot="avatar"]')` has `data-tone="on_primary"` (fails until T013). The existing tests (menu, collapsed renders nothing) keep their expectations unchanged and cover US3 scenarios 2 and 3.
- [ ] T011 [P] [US3] [TEST] In `packages/admin/src/components/layout/sidebar.spec.tsx`, add the test "shows the admin initials in a default-tone avatar". With the existing fixture (`Admin Teste`), assert that `screen.getByText('AT').closest('[data-slot="avatar"]')` has `data-tone="default"`.
- [ ] T012 [P] [US3] [TEST] Create `packages/admin/src/tests/layout/sidebar_avatar.e2e.ts`, following the pattern of `packages/admin/src/tests/hoteis/hoteis.e2e.ts` and using `loginAsAdmin` from `../utils/login_as_admin`. Open the sidebar with the same control the admin sidebar spec uses. Locate `[data-slot="avatar"]` with text `AT` and assert that it is visible, has `data-tone="default"`, and has `border-top-width` `2px` and `border-top-left-radius` `16px`.

### Implementation for User Story 3

- [X] T013 [P] [US3] [PROD] In `packages/ui/src/patterns/sidebar_user_card/sidebar_user_card.tsx`, pass `tone="on_primary"` to `<Avatar className="size-9">` and keep the fallback classes. Run `pnpm --filter @hotelmind/ui exec vitest run src/patterns/sidebar_user_card/sidebar_user_card.spec.tsx src/tests/a11y.spec.tsx`.
- [X] T014 [P] [US3] [PROD] In `packages/admin/src/components/layout/sidebar.tsx` (lines ~55-59), pass an explicit `tone="default"` to `<Avatar className="h-12 w-12 shrink-0">`. Run `pnpm --filter admin exec vitest run src/components/layout/sidebar.spec.tsx` and `pnpm --filter admin exec playwright test src/tests/layout/sidebar_avatar.e2e.ts`.

**Checkpoint**: All three consumers are updated.

---

## Phase 6: Polish

- [X] T015 [PROD] Search `packages/ui/src`, `packages/web/src` and `packages/admin/src` for `rounded-full` passed to `Avatar`/`AvatarFallback` and remove any you find (none are expected today).
- [X] T016 [PROD] Run `pnpm exec biome check --write packages/ui packages/web packages/admin`, then `pnpm --filter @hotelmind/ui typecheck`, `pnpm --filter web typecheck` and `pnpm --filter admin typecheck`.
- [ ] T017 [TEST] Run the manual validation in `specs/036-avatar-ring-squircle/quickstart.md` (Storybook light/dark, web, admin) and confirm the SC-003 contrast values listed in `research.md` R1.

---

## Dependencies & Execution Order

- T001 → T002 → T003 (foundational API) → all stories.
- US1: T004 → T005 → T006.
- US2: needs T003, plus T005 for the E2E style checks. T007 and T008 come before T009.
- US3: needs T003, plus T005 for the E2E style checks. T010, T011 and T012 come before T013 and T014.
- Polish runs after all stories.

## Parallel Opportunities

- After T003, `qa-tester` can write T004, T007, T008, T010, T011 and T012 in parallel (all in different files).
- After T005, T009, T013 and T014 can run in parallel (different files and packages).

## Implementation Strategy

MVP = Phases 1-3 (US1). Changing the primitive already restyles all three consumers with the `default` tone. US2 then makes the ring visible on the web blue header. US3 sets explicit tones in admin and in the user card.

## Task ownership summary

- **qa-tester [TEST]**: T004, T007, T008, T010, T011, T012, T017
- **fullstack-specialist [PROD]**: T001, T002, T003, T005, T006, T009, T013, T014, T015, T016
