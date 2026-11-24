---
description: "Task list for 038-group-master-field"
---

# Tasks: Campo "Master" no cadastro de grupos

**Input**: Design documents from `/specs/038-group-master-field/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/grupos_api.md, quickstart.md

**Tests**: TDD is mandatory (constitution VII, root `CLAUDE.md`). Every test task precedes the production task it drives and must be seen failing (Red) first.

**Organization**: Grouped by user story. Owner tags:

- **[TEST]**: writes tests / test infrastructure → `qa-tester`
- **[PROD]**: production code → `fullstack-specialist`

## Format: `[ID] [P?] [Story] [Owner] Description`

- **[P]**: parallelizable (different files, no dependency on an incomplete task)
- Paths are repository-relative.

**Do not touch** feature-037 work in the tree beyond the explicitly listed additive edits (`packages/web/src/mocks/handlers.ts` gets one import + one spread line).

---

## Phase 1: Setup

No setup: existing packages, tooling and test infrastructure are reused.

---

## Phase 2: Foundational (contract → data model → domain)

**Purpose**: `master` exists in contract, database, repository and entity. Blocks every story.

- [ ] T001 [PROD] In `packages/.contracts/src/grupos.ts` add `export type GrupoMaster = 'S' | 'N'` and the field `master: GrupoMaster` to `interface Grupo` (after `status`). Ensure it is re-exported by `packages/.contracts/src/index.ts` (it already re-exports `grupos.ts`; add only if missing; that file has uncommitted 037 changes, keep them).
- [ ] T002 [PROD] In `packages/api/src/prisma/schema.prisma`, `model Grupo`, add after `status`: `master String @default("N") @db.Char(1)` (data-model: "char(1) 'S'/'N', not null, default 'N'"). Do not alter other models (037 changes present).
- [ ] T003 [PROD] Create `packages/api/src/prisma/migrations/20261124130000_add_master_to_grupos/migration.sql` containing exactly `ALTER TABLE "grupos" ADD COLUMN "master" CHAR(1) NOT NULL DEFAULT 'N';` then run `pnpm --filter api exec prisma generate`.
- [ ] T004 [PROD] In `packages/api/src/core/repositories/groups/group.repository.ts` add `master?: string` to `CreateGroupData` and `UpdateGroupData`.
- [X] T005 [TEST] In `packages/api/src/core/repositories/groups/in-memory/in_memory_group_repository.ts`: `create` stores `master: data.master ?? 'N'`; `update` stores `master: data.master ?? old.master`.
- [X] T006 [TEST] In `packages/api/src/core/entities/grupo.spec.ts` add failing cases: entity exposes `master`; `is_master` is `true` for `'S'` and `false` for `'N'`. Add `master: 'N'` to existing fixture props.
- [ ] T007 [PROD] In `packages/api/src/core/entities/grupo.ts` add `master: string` to `GrupoProps`, `readonly master: string`, assign in constructor, and getter `get is_master(): boolean { return this.master === 'S' }`. Makes T006 green.
- [ ] T008 [PROD] In `packages/api/src/core/repositories/groups/implementation/postgres_group_repository.ts`: `create` writes `master: data.master ?? 'N'`; `update` adds `...(data.master !== undefined && { master: data.master })`. Rows already flow into `new Grupo(row)`.
- [ ] T009 [P] [PROD] In `packages/api/src/db/seeds/desenvolvimento/hotel_seed.ts` set `master: 'S'` on the `'Administrador'` group create.

**Checkpoint**: `pnpm --filter api exec vitest run src/core/entities/grupo.spec.ts` green.

---

## Phase 3: User Story 1 - Definir "Master" ao criar um grupo (Priority: P1) MVP

**Goal**: Create a group with Master Sim/Não (default Não) from the "Novo grupo" form; API persists and returns it.

**Independent Test**: In "Novo grupo", "Não" is preselected; choose "Sim", save; POST body carries `master: 'S'` and the API returns/persists `master: 'S'`. Saving without touching sends/persists `'N'`.

### Tests for User Story 1 (write first, must fail)

- [X] T010 [P] [US1] [TEST] `packages/api/src/core/usecases/groups/create_group_use_case.spec.ts`: (a) without `master` the created group has `master === 'N'`; (b) with `master: 'S'` it has `'S'`; (c) `hotel_id` equals the input hotel. Use `InMemoryGroupRepository`.
- [X] T011 [US1] [TEST] `packages/api/src/routes/groups/groups_routes.spec.ts` (POST/GET): `POST /grupos` without master → 201 `master: 'N'`; with `master: 'S'` → 201 `master: 'S'`; with `master: 'X'` → 400 and nothing created; body containing another `hotel_id` → group created under the JWT hotel; `GET /grupos` items include `master`; `GET /grupos/:id` includes `master`.
- [X] T012 [P] [US1] [TEST] Create `packages/web/src/components/grupos/grupo_master_field.spec.tsx`: renders `getByRole('radiogroup', { name: 'Master' })` with radios named "Sim" and "Não"; `value='N'` checks "Não", `value='S'` checks "Sim"; clicking "Sim" calls `onChange('S')`, clicking "Não" calls `onChange('N')`; `disabled` disables both radios.
- [X] T013 [US1] [TEST] `packages/web/src/pages/app/grupos/novo.spec.tsx` (MSW `server.use`): "Não" radio checked on render; selecting "Sim" and saving sends `master: 'S'` in the `POST /grupos` body; saving untouched sends `master: 'N'`. Keep existing route-sync tests passing.

### Implementation for User Story 1

- [ ] T014 [P] [US1] [PROD] `packages/api/src/schemas/groups/create_group_schema.ts`: body `master: z.enum(['S', 'N']).optional().default('N')`; response `master: z.enum(['S', 'N'])`.
- [ ] T015 [US1] [PROD] Add `master: z.enum(['S', 'N'])` to `group_item_schema` in `packages/api/src/schemas/groups/list_groups_schema.ts` and to `group_schema` in `packages/api/src/routes/groups/groups_routes.ts`. No use case change needed (pass-through); makes T010/T011 green.
- [ ] T016 [P] [US1] [PROD] `packages/web/src/schemas/grupos/grupo_schema.ts`: add `master: z.enum(['S', 'N']).default('N')`.
- [ ] T017 [P] [US1] [PROD] `packages/web/src/api/grupos.service.ts`: add `master?: GrupoMaster` (imported from `@hotelmind/contracts`) to `CreateGrupoPayload` and `UpdateGrupoPayload`.
- [ ] T018 [US1] [PROD] Create `packages/web/src/components/grupos/grupo_master_field.tsx` exporting `GrupoMasterField({ value, onChange, disabled }: { value: GrupoMaster; onChange: (v: GrupoMaster) => void; disabled?: boolean })`: `<Label id="master-label">Master</Label>` + `div role="radiogroup" aria-labelledby="master-label" className="flex h-9 items-center gap-6"`, two native `input type="radio" name="master"` (ids `master_sim` / `master_nao`, className `h-4 w-4 cursor-pointer accent-primary`) each with `<Label htmlFor>` "Sim" / "Não" (pattern of `packages/web/src/pages/app/regimes_alimentacao/novo.tsx`). Makes T012 green.
- [ ] T019 [US1] [PROD] `packages/web/src/pages/app/grupos/novo.tsx`: take `control` from `useForm`, `defaultValues: { status: 'S', master: 'N' }`, render `<Controller name="master" control={control} render={({ field }) => <GrupoMasterField value={field.value} onChange={field.onChange} disabled={isPending} />} />` inside "Dados do grupo" right after the Status block. Makes T013 green.
- [X] T020 [US1] [TEST] MSW for E2E: create `packages/web/src/mocks/grupos/grupos_handlers.ts` exporting `grupos_handlers` with an in-memory store (initially empty) implementing `GET /rotas` (small fixed list), `GET /grupos` (paginated `{ data, meta }`), `POST /grupos` (defaults `status 'S'`, `master 'N'`, 409 on duplicate name), `GET /grupos/:id` (404 when missing), `PUT /grupos/:id` (partial merge), `GET`/`PUT /grupos/:id/rotas`. Remove the `GET /grupos` handler and the `grupos` array from `packages/web/src/mocks/usuarios/usuarios_handlers.ts`, and register `...grupos_handlers` in `packages/web/src/mocks/handlers.ts` (additive: one import, one spread).
- [X] T021 [US1] [TEST] Create `packages/web/src/tests/grupos/grupos_master.e2e.ts` test "cria grupo com Master Sim": open `/grupos/novo`, assert "Não" checked, fill Nome, check "Sim", save, assert toast "Grupo criado com sucesso." and redirect to `/grupos`.

**Checkpoint**: US1 independently demonstrable.

---

## Phase 4: User Story 2 - Alterar "Master" ao editar um grupo (Priority: P1)

**Goal**: Edit form shows stored value and persists changes; omitted value is preserved.

**Independent Test**: Group with `master 'N'` → edit shows "Não"; switch to "Sim", save; PUT body has `master: 'S'`; reopen shows "Sim".

### Tests for User Story 2 (write first, must fail)

- [X] T022 [P] [US2] [TEST] `packages/api/src/core/usecases/groups/update_group_use_case.spec.ts`: `master` `'N'`→`'S'` updates; update without `master` keeps the stored value; id of another hotel throws `GrupoNotFoundError`.
- [X] T023 [P] [US2] [TEST] `packages/api/src/core/usecases/groups/get_group_use_case.spec.ts`: returned group exposes the stored `master`.
- [X] T024 [US2] [TEST] `packages/api/src/routes/groups/groups_routes.spec.ts` (PUT; after T011): `PUT /grupos/:id` `{ master: 'S' }` → 200 `master: 'S'`; `{ grupo: 'Novo nome' }` → 200 with `master` unchanged; `{ master: 'X' }` → 400 and group unchanged; unknown id → 404.
- [X] T025 [P] [US2] [TEST] `packages/web/src/pages/app/grupos/editar.spec.tsx` (MSW): group fetched with `master: 'S'` → "Sim" checked after load; with `master: 'N'` → "Não" checked; switching to "Sim" and saving sends `master: 'S'` in the `PUT /grupos/:id` body.

### Implementation for User Story 2

- [ ] T026 [US2] [PROD] `packages/api/src/schemas/groups/update_group_schema.ts`: add `master: z.enum(['S', 'N']).optional()` (no default, so omission preserves). Makes T022–T024 green.
- [ ] T027 [US2] [PROD] `packages/web/src/pages/app/grupos/[id]/editar.tsx`: take `control` from `useForm`; in the `reset(...)` mapping add `master: grupo.master`; render `Controller name="master"` with `GrupoMasterField` right after Status (disabled while saving). Makes T025 green.
- [X] T028 [US2] [TEST] In `packages/web/src/tests/grupos/grupos_master.e2e.ts` (after T021) add test "altera Master de um grupo": create a group via UI (Master untouched), open it from the list, assert "Não" checked, check "Sim", save, reopen, assert "Sim" checked.

**Checkpoint**: US1 + US2 work independently.

---

## Phase 5: User Story 3 - Isolamento entre hotéis (Priority: P1)

**Goal**: Master is read/changed only within the owning hotel.

**Independent Test**: Hotel A token: `GET`/`PUT /grupos/:id` of hotel B group → 404 and B's `master` unchanged; `GET /grupos` lists only A groups with their `master`.

- [X] T029 [US3] [TEST] `packages/api/src/routes/groups/groups_routes.spec.ts` (after T024): seed hotel B group directly in `groupRepo` with `master: 'S'`; with the hotel A token (`make_token`), `GET /grupos/:idB` → 404, `PUT /grupos/:idB { master: 'N' }` → 404, then `groupRepo.findById(idB, HOTEL_B_ID)` still has `master: 'S'`; hotel A `GET /grupos` returns only hotel A groups, each with `master`.
- [X] T030 [P] [US3] [TEST] `packages/api/src/core/usecases/groups/list_groups_use_case.spec.ts`: with groups in two hotels, list for hotel A returns only A groups and each item carries `master`.
- [ ] T031 [US3] [PROD] Only if T029/T030 fail: fix `hotel_id` scoping in `packages/api/src/core/repositories/groups/implementation/postgres_group_repository.ts` / `in-memory/in_memory_group_repository.ts`. Expected no change (existing filters already scope by `hotel_id`).

E2E: not applicable for US3 (web E2E runs on MSW, which cannot model two tenants); covered by T029 route spec per `packages/api/CLAUDE.md`.

---

## Phase 6: Polish & Cross-Cutting

- [ ] T032 [PROD] Run `pnpm exec biome check --write packages/.contracts/src packages/api/src packages/web/src` and fix remaining issues in files touched by this feature only.
- [ ] T033 [TEST] Run only this feature's specs per `specs/038-group-master-field/quickstart.md` (api entity/use cases/routes, web component/pages, Playwright `grupos/grupos_master.e2e.ts` and the existing `usuarios/usuarios.e2e.ts` to confirm the moved `GET /grupos` handler did not regress it).

---

## Dependencies & Execution Order

- Phase 2: T001 → T002 → T003; T004 → T005 → T006 → T007 → T008; T009 any time after T002.
- US1 (Phase 3) depends on Phase 2. Tests T010–T013 before T014–T019. T020 before T021. T018 before T019.
- US2 depends on Phase 2 and on T016–T018 (shared web schema/service/component). T024 after T011 (same file); T028 after T021 (same file).
- US3 depends on Phase 2 and T015 (response exposes `master`); T029 after T024 (same file).
- Polish last.

## Parallel Examples

- US1 tests: T010, T012 in parallel; then T011 and T013.
- US1 implementation: T014, T016, T017 in parallel; then T015, T018 → T019.
- US2: T022, T023, T025 in parallel.
- US3: T030 in parallel with T029.

## Implementation Strategy

1. MVP: Phase 2 + US1 (create with Master, list/detail expose it).
2. Add US2 (edit), then US3 isolation regression specs.
3. Polish (Biome, targeted test runs). Never commit without user approval.

## Ownership summary

- **qa-tester**: T005, T006, T010, T011, T012, T013, T020, T021, T022, T023, T024, T025, T028, T029, T030, T033
- **fullstack-specialist**: T001, T002, T003, T004, T007, T008, T009, T014, T015, T016, T017, T018, T019, T026, T027, T031, T032
