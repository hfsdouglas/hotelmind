---

description: "Tasks for 037-user-profile-avatar-password"
---

# Tasks: Meu perfil (foto e senha) a partir do avatar do menu lateral

**Input**: Design documents from `/specs/037-user-profile-avatar-password/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/perfil_contracts.md, contracts/perfil_api.md, quickstart.md

**Tests**: Mandatory (TDD, constitution + root `CLAUDE.md`). Every [TEST] task must be written and seen failing before the [PROD] task that satisfies it.

**Ownership**: **[TEST]** tasks go to `qa-tester`; **[PROD]** tasks go to `fullstack-specialist`.

**Status (2026-11-24 review)**: test tasks marked `[X]` are already written and currently fail (red phase): T003, T009, T010, T012, T013, T014, T015, T023, T024, T025, T034, T035. Remaining test work: T016, T017, T026, T027, T028, T036, T037 (then T040, T042). All production tasks are still open.

## Format: `[ID] [P?] [Story] [TEST|PROD] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (avatar link + Meu perfil page), US2 (photo), US3 (password)
- Run only the specs touched by the task (`pnpm --filter <pkg> exec vitest run <path>` / `pnpm --filter web exec playwright test <path>`), never the whole suite.

---

## Phase 1: Setup (contracts first)

- [X] T001 [PROD] Create `packages/.contracts/src/perfil.ts` with `Perfil { id: string; nome_completo: string; email: string; avatar: string | null }` and `UpdatePerfilPayload { avatar?: string | null; senha_atual?: string; nova_senha?: string; confirmacao_nova_senha?: string }` exactly as in `contracts/perfil_contracts.md` (types only, JSDoc on `avatar`: "Base64 data URL (png | jpeg | webp); null when the user has no photo"; on the payload: "Omit avatar to keep it, send null to remove it. Password fields are all-or-none"). Add `export * from './perfil.js'` to `packages/.contracts/src/index.ts`. Do NOT add `avatar` to `AuthUser` or `Usuario`.

---

## Phase 2: Foundational (data model, fakes, shared web plumbing)

**Blocks all user stories.**

- [X] T002 [PROD] In `packages/api/src/prisma/schema.prisma` add to `model User`: `avatar String? @db.Text` (nullable, "Base64 data URL `data:image/(png|jpeg|webp);base64,...`, decoded size <= 1,048,576 bytes. `null` = no photo"). Create `packages/api/src/prisma/migrations/20261124120000_add_avatar_to_users/migration.sql` containing `ALTER TABLE "users" ADD COLUMN "avatar" TEXT;` and regenerate the client with `pnpm --filter api db:generate` (the script passes `--schema src/prisma/schema.prisma`; a bare `prisma generate` does not find the schema). Apply locally with `pnpm --filter api db:migrate`.
- [X] T003 [TEST] In `packages/api/src/core/entities/user.spec.ts` add tests: (a) `new User({...props})` without `avatar` exposes `avatar === null`; (b) with `avatar: 'data:image/png;base64,AAAA'` exposes that string. Fails until T004. Also, in `packages/api/src/routes/users/users_routes.spec.ts`, seed a user with an avatar and assert `GET /usuarios` items and `GET /usuarios/:id` do not have an `avatar` property (FR-018 regression guard; passes as long as `user_response_schema` is unchanged).
- [X] T004 [PROD] In `packages/api/src/core/entities/user.ts` add `avatar?: string | null` to `UserProps` and `readonly avatar: string | null` (default `null`). In `packages/api/src/core/repositories/users/user.repository.ts` add `avatar?: string | null` to `UpdateUserData` (`undefined` = keep, `null` = remove). In `packages/api/src/core/repositories/users/in-memory/in_memory_user_repository.ts` make `update` apply `avatar` with `'avatar' in data ? data.avatar ?? null : old.avatar` and keep `senha` stored as given (plain, for fakes).
- [X] T005 [PROD] In `packages/api/src/core/repositories/users/implementation/postgres_user_repository.ts`: map `avatar` in `toUser`; in `update` set `updateData.avatar = data.avatar` when `data.avatar !== undefined`; in `list` exclude the column (`omit: { avatar: true }` or an explicit `select` without it) so user listings never load images (FR-018). `findById`/`findByEmail` keep loading it. The existing `GET /usuarios` / `GET /usuarios/:id` responses stay without `avatar` (`user_response_schema` unchanged; guarded by T003).
- [X] T006 [P] [PROD] Create `packages/api/src/core/errors/perfil_errors.ts` with explicit classes (each sets `name`): `SenhaAtualIncorretaError` ("Senha atual incorreta."), `NovaSenhaIgualAtualError` ("A nova senha deve ser diferente da senha atual."), `AvatarInvalidoError(message)` (used with "Formato inválido. Use PNG, JPEG ou WEBP." and "A foto deve ter no máximo 1 MB."), `AlteracaoSenhaEmSuporteError` ("A senha não pode ser alterada durante uma sessão de suporte."). Reuse existing `UsuarioNotFoundError` from `core/errors/usuario_errors.ts` for 404.
- [X] T007 [P] [PROD] Create `packages/api/src/core/services/avatar_data_url_service.ts` exporting `AVATAR_MAX_BYTES = 1_048_576`, `AVATAR_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const` and `assert_valid_avatar_data_url(value: string): void` that throws `AvatarInvalidoError('Formato inválido. Use PNG, JPEG ou WEBP.')` unless it matches `^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$`, and throws `AvatarInvalidoError('A foto deve ter no máximo 1 MB.')` when decoded bytes (`Math.floor(b64.length * 3 / 4) - padding`) exceed `AVATAR_MAX_BYTES`. No I/O. (Covered by use case specs; no dedicated spec per back-end rules.)
- [X] T008 [P] [PROD] Create `packages/web/src/api/perfil.service.ts`: `perfilService.get(): Promise<Perfil>` (`GET /perfil`) and `perfilService.update(payload: UpdatePerfilPayload): Promise<Perfil>` (`PUT /perfil`), types from `@hotelmind/contracts`, using `api` from `@/lib/axios`.
- [X] T009 [P] [TEST] Create `packages/web/src/mocks/perfil/perfil_handlers.ts` per `contracts/perfil_api.md`: module-level `perfil_state` initialised from exported `perfil_fixture = { id: 'user-1', nome_completo: 'Test User', email: 'test@example.com', avatar: null }` plus exported `reset_perfil_state()`; `GET ${BASE_URL}/perfil` returns the state; `PUT ${BASE_URL}/perfil` returns 422 `{ message: 'Senha atual incorreta.' }` when `senha_atual === 'senha-errada'`, otherwise merges `avatar` (when the key is present) and returns 200 with the state. Register in `packages/web/src/mocks/handlers.ts` and call `reset_perfil_state()` in the `afterEach` of `packages/web/src/tests/setup.ts`.
- [X] T010 [P] [TEST] Create `packages/web/src/hooks/use_perfil.spec.tsx` (MSW, QueryClientProvider wrapper): `usePerfil()` resolves to `perfil_fixture`; `useAtualizarPerfil()` mutation with `{ avatar: 'data:image/png;base64,AAAA' }` updates the `['perfil']` cache so `usePerfil()` returns the new avatar without refetch; on 422 the mutation exposes the server `message`. Fails until T011.
- [X] T011 [PROD] Create `packages/web/src/hooks/use_perfil.ts`: `PERFIL_QUERY_KEY = ['perfil']`; `usePerfil()` (`useQuery`, `queryFn: perfilService.get`); `useAtualizarPerfil()` (`useMutation`, `mutationFn: perfilService.update`, `onSuccess: data => queryClient.setQueryData(PERFIL_QUERY_KEY, data)`).

**Checkpoint**: contracts, column, entity, fakes, service, hook and MSW in place.

---

## Phase 3: User Story 1 - Avatar do menu lateral leva ao "Meu perfil" (Priority: P1) MVP

**Goal**: sidebar avatar is a link with hover/focus affordance to `/perfil`; the page shows avatar, name, e-mail (read-only) and empty "Foto"/"Alterar senha" blocks; `GET /perfil` serves the data.

**Independent Test**: log in, open the menu, hover the avatar (pointer, dim, pencil), click, see "Meu perfil" with the session user's name and e-mail.

### Tests (write first, must fail)

- [X] T012 [P] [US1] [TEST] Create `packages/api/src/core/usecases/perfil/get_perfil_use_case.spec.ts` with `InMemoryUserRepository`: returns `{ id, nome_completo, email, avatar }` (no `senha`, `cpf`, `grupos_ids`) for `(userId, hotelId)`; throws `UsuarioNotFoundError` when the user exists but in another hotel (cross-hotel isolation) and when absent.
- [X] T013 [P] [US1] [TEST] Create `packages/api/src/routes/perfil/perfil_routes.spec.ts` following `packages/api/src/routes/users/users_routes.spec.ts` (fastify + cookie + jwt + `authPlugin`, `vi.mock('@/lib/prisma')`, `vi.mock` of `PostgresUserRepository` returning an `InMemoryUserRepository`, and `vi.mock('@/lib/bcrypt_password_hasher')` with `compare: (plain, hashed) => plain === hashed`). `GET /perfil` cases: 401 without cookie; 200 with the token user's `Perfil` (seed user A of `hotel-001` and user B of `hotel-002`; token A never returns B); 404 when the token's `sub` belongs to a user of another hotel.
- [X] T014 [P] [US1] [TEST] Create `packages/web/src/components/layout/sidebar_avatar_link.spec.tsx` (MemoryRouter + QueryClient + MSW): renders a link with accessible name "Editar meu perfil" and `href="/perfil"`; shows initials "TU" when `avatar` is null; shows an `img` with the data URL when the `['perfil']` query returns an avatar; contains a decorative (`aria-hidden`) edit icon element; clicking calls `onNavigate`. Uses the shared helper `packages/web/src/tests/utils/stub_image_loaded.ts` (jsdom never loads images, so Radix `AvatarImage` needs it; also used by T026/T016 when asserting an `img`).
- [X] T015 [P] [US1] [TEST] In `packages/web/src/components/layout/sidebar.spec.tsx` add: "avatar links to Meu perfil and closes the menu" (click link "Editar meu perfil" → `onClose` called, location `/perfil`). Keep existing initials/hotel assertions (cross-hotel scenario of 036) passing.
- [X] T016 [P] [US1] [TEST] Create `packages/web/src/pages/app/perfil/perfil_page.spec.tsx` (render with providers + MSW, `AuthContext` session of Test User): heading "Meu perfil"; read-only name "Test User" and e-mail "test@example.com"; blocks "Foto" and "Alterar senha" visible; button "Salvar" disabled initially; "Cancelar" navigates back; the page also renders when the session has `rotas: []` (US1-6, no permission dependency).
- [X] T017 [P] [US1] [TEST] Update `packages/web/src/tests/navegacao/sidebar_avatar.e2e.ts`: fix the info-block locator (the avatar is now inside the link, so take the sibling of `page.getByRole('link', { name: 'Editar meu perfil' })` instead of the avatar); add tests: hover the link → `cursor: pointer` on the link, overlay element (`[data-slot="avatar-edit-overlay"]`) becomes visible (opacity 1) and the avatar's `border-top-color` is unchanged versus before hover; focus via keyboard shows the same overlay; click → URL `/perfil` and heading "Meu perfil" visible.

### Implementation

- [X] T018 [US1] [PROD] Create `packages/api/src/core/usecases/perfil/get_perfil_use_case.ts` (`GetPerfilUseCase(userRepository: IUserRepository)`, `execute(userId, hotelId): Promise<Perfil>` via `findById(userId, hotelId)`, throws `UsuarioNotFoundError`).
- [X] T019 [US1] [PROD] Create `packages/api/src/schemas/perfil/perfil_schema.ts` with `perfil_response_schema` (`id`, `nome_completo`, `email`, `avatar: z.string().nullable()`) and its inferred type, derived from the contract (constitution I): import `type Perfil` from `@hotelmind/contracts` and declare `perfil_response_schema = z.object({...}) satisfies z.ZodType<Perfil>` so any drift from `packages/.contracts/src/perfil.ts` fails `tsc`. Create `packages/api/src/routes/perfil/perfil_routes.ts` (`export async function perfil_routes(app: FastifyTypedInstance)`, composition root: `PostgresUserRepository(db)`, `BcryptPasswordHasher`, use cases) with `GET /perfil` (`onRequest: [app.authenticate]`, tag `Perfil`, responses 200/401/404) using only `request.user.userId` and `request.user.hotelId`. Register `perfil_routes` in `packages/api/src/plugins/fastify_routes.ts`.
- [X] T020 [US1] [PROD] Create `packages/web/src/components/layout/sidebar_avatar_link.tsx` (`SidebarAvatarLink({ nomeCompleto, onNavigate })`): React Router `Link to="/perfil"` with `aria-label="Editar meu perfil"`, classes `group relative shrink-0 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground`; inside, `Avatar tone="on_primary" className="size-[4.25rem]"` (keep the 68 px comment from `sidebar.tsx`), `AvatarImage src={perfil.avatar}` when present, `AvatarFallback` with initials (move `initials()` from `sidebar.tsx`), and an overlay `<span aria-hidden data-slot="avatar-edit-overlay" className="pointer-events-none absolute inset-1 flex items-center justify-center rounded-[9px] bg-black/0 opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100 group-focus-visible:bg-black/30 group-focus-visible:opacity-100">` with Lucide `Pencil` (`size-5 text-white`). Photo from `usePerfil()`; initials while loading/null. No change to `packages/ui`.
- [X] T021 [US1] [PROD] In `packages/web/src/components/layout/sidebar.tsx` replace the inline `Avatar` block with `<SidebarAvatarLink nomeCompleto={session.user.nome_completo} onNavigate={handleLinkClick} />`.
- [X] T022 [US1] [PROD] Create `packages/web/src/components/perfil/perfil_form.tsx` (US1 shell): `CrudFormLayout` from `@/components/forms/crud_form_layout` with title "Meu perfil", `backTo="/"`, one card containing a read-only identity block (nome completo, e-mail), and placeholders for `SecaoFotoPerfil` / `SecaoAlterarSenha` headings "Foto" and "Alterar senha"; actions: `SaveButton` "Salvar" (disabled while `!isDirty || isPending`) and outline "Cancelar" (`navigate(-1)`). Create `packages/web/src/pages/app/perfil/index.tsx` (`PerfilPage`: `usePerfil()`, loading state, renders `PerfilForm`) and add `{ path: '/perfil', element: <PerfilPage /> }` under the authenticated layout in `packages/web/src/routes.tsx` (not in the permission seed nor nav).

**Checkpoint**: US1 independently demoable.

---

## Phase 4: User Story 2 - Alterar a foto de perfil (Priority: P2)

**Goal**: choose/preview/remove/save photo (PNG/JPEG/WEBP <= 1,048,576 bytes), persisted in `users.avatar`, reflected in the sidebar.

**Independent Test**: save a 200 KB PNG → toast + sidebar photo; select a 1.5 MB file → rejected, nothing sent.

### Tests (write first, must fail)

- [X] T023 [P] [US2] [TEST] Create `packages/api/src/core/usecases/perfil/update_perfil_use_case.spec.ts` (in-memory repo + fake hasher `compare: (p, h) => p === h`) avatar cases: sets a valid png/jpeg/webp data URL; `avatar: null` removes; omitted `avatar` keeps the current one; `data:image/gif;base64,...` and `data:image/svg+xml;base64,...` and a non-data-URL string throw `AvatarInvalidoError` "Formato inválido. Use PNG, JPEG ou WEBP."; a payload of exactly 1,048,576 decoded bytes is accepted and 1,048,577 throws "A foto deve ter no máximo 1 MB."; nothing is written on error; user of another hotel → `UsuarioNotFoundError` and the other user's avatar is unchanged.
- [X] T024 [P] [US2] [TEST] In `packages/api/src/routes/perfil/perfil_routes.spec.ts` add `PUT /perfil` avatar cases: 200 returns updated `Perfil` and a later `GET` reflects it; 422 for gif and for > 1 MiB decoded (message as above); 413 for a body > 2 MiB; 400 for empty body `{}` ("Nenhuma alteração informada.") and for extra keys `id` / `hotel_id` (strict schema); 401 without cookie; isolation: token A updating avatar leaves user B (other hotel) unchanged.
- [X] T025 [P] [US2] [TEST] Create `packages/web/src/lib/foto_perfil.spec.ts`: `validar_foto_perfil(file)` returns `null` for png/jpeg/webp up to 1,048,576 bytes, "A foto deve ter no máximo 1 MB." for 1,048,577 bytes, "Formato inválido. Use PNG, JPEG ou WEBP." for `image/gif`, `image/svg+xml`, `application/pdf`; `ler_arquivo_como_data_url(file)` resolves to a `data:image/...;base64,` string.
- [X] T026 [P] [US2] [TEST] Create `packages/web/src/components/perfil/secao_foto_perfil.spec.tsx` (RHF wrapper): selecting a valid PNG updates the preview `img`; selecting a 1.5 MB file or a GIF shows the matching error text and keeps the preview; "Remover foto" visible only when there is an avatar and sets the field to null (initials shown); input has `accept="image/png,image/jpeg,image/webp"`.
- [X] T027 [P] [US2] [TEST] In `packages/web/src/components/perfil/perfil_form.spec.tsx` (create) add photo cases with MSW: choose PNG → "Salvar" enabled → submit sends `PUT /perfil` with only `{ avatar }` → toast "Perfil atualizado com sucesso."; remove + save sends `{ avatar: null }`; 5xx shows "Não foi possível atualizar o perfil." and keeps the preview; button disabled while pending.
- [X] T028 [P] [US2] [TEST] Create `packages/web/src/tests/perfil/meu_perfil.e2e.ts` (login_as_staff, open menu, click "Editar meu perfil"): upload a small PNG via `setInputFiles` → save → toast and sidebar avatar `img` with `src` starting `data:image/png`; upload a generated buffer of 1,048,577 bytes `image/png` → "A foto deve ter no máximo 1 MB." and no PUT request (assert with `page.on('request')`).

### Implementation

- [X] T029 [US2] [PROD] Create `packages/api/src/core/usecases/perfil/update_perfil_use_case.ts` (`UpdatePerfilUseCase(userRepository: IUserRepository, passwordHasher: IPasswordHasher)`, `execute({ userId, hotelId, emSuporte, avatar?, senhaAtual?, novaSenha? }): Promise<Perfil>`): load via `findById` → `UsuarioNotFoundError`; if `avatar` is a string call `assert_valid_avatar_data_url`; then a single `update(userId, hotelId, { avatar })` (only keys present). Leave a clear seam for US3 password checks before the write.
- [X] T030 [US2] [PROD] In `packages/api/src/schemas/perfil/perfil_schema.ts` add `update_perfil_body_schema` (`.strict()`: `avatar: z.string().nullable().optional()`, password trio optional) with refine "Nenhuma alteração informada." when neither `avatar` key nor any password field is present; export inferred type. Tie it to the contract with `satisfies z.ZodType<UpdatePerfilPayload>` (type imported from `@hotelmind/contracts`). In `packages/api/src/routes/perfil/perfil_routes.ts` add `PUT /perfil` with `bodyLimit: PERFIL_BODY_LIMIT_BYTES` (`2 * 1024 * 1024`, named constant in the route file), responses 200/400/401/403/404/413/422, passing `emSuporte: Boolean(request.user.suporte)`; map `UsuarioNotFoundError`→404, `AvatarInvalidoError`→422.
- [X] T031 [P] [US2] [PROD] Create `packages/web/src/lib/foto_perfil.ts` with `FOTO_PERFIL_MAX_BYTES = 1_048_576`, `FOTO_PERFIL_TIPOS = ['image/png', 'image/jpeg', 'image/webp']`, `FOTO_PERFIL_ACCEPT` string, `validar_foto_perfil(file: File): string | null`, `ler_arquivo_como_data_url(file: File): Promise<string>` (FileReader).
- [X] T032 [US2] [PROD] Create `packages/web/src/schemas/perfil/perfil_schema.ts` (RHF/Zod form: `avatar: Perfil['avatar']` typed from `@hotelmind/contracts`, password fields as strings; password refinements are added in T039; the submit handler maps form values to an `UpdatePerfilPayload` from the contract, never a locally redefined payload type) and `packages/web/src/components/perfil/secao_foto_perfil.tsx` (block "Foto": `Avatar` preview with image/initials, hidden file input `accept={FOTO_PERFIL_ACCEPT}` triggered by "Escolher foto", "Remover foto", inline error from `validar_foto_perfil`, sets the RHF `avatar` field with `shouldDirty`).
- [X] T033 [US2] [PROD] In `packages/web/src/components/perfil/perfil_form.tsx` wire `SecaoFotoPerfil`, `useAtualizarPerfil()`; build payload with `avatar` only when dirty; on success `toast.success('Perfil atualizado com sucesso.')` and `form.reset` to the returned values; on error `toast.error(message ?? 'Não foi possível atualizar o perfil.')` keeping values.

**Checkpoint**: US1 + US2 work independently.

---

## Phase 5: User Story 3 - Alterar a senha de acesso (Priority: P3)

**Goal**: change password with current/new/confirmation; atomic with photo; support session blocked.

**Independent Test**: change password, log out, log in with the new one (old fails).

### Tests (write first, must fail)

- [X] T034 [P] [US3] [TEST] In `packages/api/src/core/usecases/perfil/update_perfil_use_case.spec.ts` add password cases: correct current + new (>= 8) → stored `senha` equals the new value (fake repo, plain); wrong current → `SenhaAtualIncorretaError` and neither password nor avatar (sent together) changes; new equal to current → `NovaSenhaIgualAtualError`; `emSuporte: true` with password fields → `AlteracaoSenhaEmSuporteError`, while `emSuporte: true` with only avatar succeeds.
- [X] T035 [P] [US3] [TEST] In `packages/api/src/routes/perfil/perfil_routes.spec.ts` add: 200 on valid change (subsequent compare with new password true); 400 for partial trio, `nova_senha` with 7 chars, confirmation mismatch ("As senhas não conferem."); 422 "Senha atual incorreta." (and assert status is not 401); 422 new == current; 403 when the token carries `suporte`; isolation: token A changing password never changes user B's `senha`.
- [X] T036 [P] [US3] [TEST] Create `packages/web/src/components/perfil/secao_alterar_senha.spec.tsx` and extend `packages/web/src/components/perfil/perfil_form.spec.tsx`: three password inputs (type password) labelled "Senha atual", "Nova senha", "Confirmar nova senha"; partial fill → "Informe a senha atual." etc. and no request; 7 chars → "A nova senha deve ter no mínimo 8 caracteres."; mismatch → "As senhas não conferem."; MSW 422 (`senha_atual: 'senha-errada'`) → message under "Senha atual", session not cleared (`clearSession` not called); success clears the three fields; with `session.suporte` the block is disabled and shows "A senha não pode ser alterada durante uma sessão de suporte.".
- [X] T037 [P] [US3] [TEST] In `packages/web/src/tests/perfil/meu_perfil.e2e.ts` add: wrong current password (`senha-errada`) → error under "Senha atual" and still on `/perfil` (not redirected to login); valid change → toast and empty fields.

### Implementation

- [X] T038 [US3] [PROD] In `packages/api/src/core/usecases/perfil/update_perfil_use_case.ts` add, before any write: if password fields present → `emSuporte` → `AlteracaoSenhaEmSuporteError`; `!(await passwordHasher.compare(senhaAtual, user.senha))` → `SenhaAtualIncorretaError`; `await passwordHasher.compare(novaSenha, user.senha)` → `NovaSenhaIgualAtualError`; include `senha: novaSenha` in the single `update` call (repository hashes with bcrypt). In `packages/api/src/schemas/perfil/perfil_schema.ts` add refines: trio all-or-none, `nova_senha.min(8)`, `confirmacao_nova_senha === nova_senha` ("As senhas não conferem."). In `packages/api/src/routes/perfil/perfil_routes.ts` map `SenhaAtualIncorretaError`/`NovaSenhaIgualAtualError`→422 and `AlteracaoSenhaEmSuporteError`→403.
- [X] T039 [US3] [PROD] In `packages/web/src/schemas/perfil/perfil_schema.ts` add the password refinements (messages "Informe a senha atual.", "Informe a nova senha.", "Confirme a nova senha.", "A nova senha deve ter no mínimo 8 caracteres.", "As senhas não conferem."). Create `packages/web/src/components/perfil/secao_alterar_senha.tsx` (block "Alterar senha", three `Input type="password"` via `Form` fields, disabled with notice when `session.suporte`). In `packages/web/src/components/perfil/perfil_form.tsx` include the trio in the payload only when filled, map a 422 "Senha atual incorreta." to `form.setError('senha_atual', ...)`, and reset password fields after success.

**Checkpoint**: all stories functional.

---

## Phase 6: Polish & Cross-Cutting

- [ ] T040 [TEST] Run the specs touched by this feature (commands in `specs/037-user-profile-avatar-password/quickstart.md`) and the two E2E files; all green.
- [X] T041 [PROD] Run `pnpm exec biome check --write packages/.contracts packages/api packages/web` and fix remaining diagnostics.
- [ ] T042 [TEST] Execute the manual validation in `specs/037-user-profile-avatar-password/quickstart.md` (steps 1-10, incl. 413/422 via curl and the support session).

---

## Dependencies & Execution Order

- T001 → Phase 2. T002 → T004 → T005. T006, T007, T008, T009 parallel after T001. T010 → T011.
- US1 (T012-T022) needs Phase 2. US2 (T023-T033) needs Phase 2 and the US1 route file/page shell (T019, T022). US3 (T034-T039) needs T029/T030 (same use case, schema and route files).
- Within each story: [TEST] tasks first (fail), then [PROD] in listed order.
- T040-T042 last.

## Parallel Examples

- After T001: T006, T007, T008, T009 together.
- US1 tests: T012, T013, T014, T015, T016, T017 together (different files).
- US2 tests: T023, T024, T025, T026, T027, T028 together.
- US3 tests: T034, T035, T036, T037 together (append to files already created in US2; coordinate edits per file).

## Implementation Strategy

1. MVP = Phase 1 + 2 + US1 (avatar becomes a link to a read-only "Meu perfil").
2. Add US2 (photo), then US3 (password); each is shippable on its own.
3. Polish.

## Ownership summary

- **qa-tester ([TEST])**: T003, T009, T010, T012, T013, T014, T015, T016, T017, T023, T024, T025, T026, T027, T028, T034, T035, T036, T037, T040, T042 (already written, red: T003, T009, T010, T012, T013, T014, T015, T023, T024, T025, T034, T035; open: T016, T017, T026, T027, T028, T036, T037, T040, T042)
- **fullstack-specialist ([PROD])**: T001, T002, T004, T005, T006, T007, T008, T011, T018, T019, T020, T021, T022, T029, T030, T031, T032, T033, T038, T039, T041
