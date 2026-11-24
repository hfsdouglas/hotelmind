---

description: "Tasks for 039-quote-to-reservation"
---

# Tasks: Converter orçamento em reserva

**Input**: Design documents from `/specs/039-quote-to-reservation/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/shared_types.md, contracts/api_endpoints.md, contracts/web_ui.md, quickstart.md

**Tests**: Mandatory (TDD, constitution + root `CLAUDE.md`). Every [TEST] task must be written and seen failing before the [PROD] task that satisfies it.

**Ownership**: **[TEST]** tasks go to `qa-tester`; **[PROD]** tasks go to `fullstack-specialist`.

## Format: `[ID] [P?] [Story] [TEST|PROD] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (convert), US2 (blocking rules/errors), US3 (converted quote locked + links), US4 (cross-hotel isolation)
- Run only the specs touched by the task (`pnpm --filter <pkg> exec vitest run <path>` / `pnpm --filter web exec playwright test <path>`), never the whole suite.
- Error messages are quoted verbatim from `contracts/api_endpoints.md`; use them exactly.

---

## Phase 1: Setup (contracts first)

- [X] T001 [PROD] In `packages/.contracts/src/orcamentos.ts`: extend `OrcamentoStatus` with `'convertido'`; add `export type OrcamentoStatusEditavel = Exclude<OrcamentoStatus, 'convertido'>`; add `export interface OrcamentoReservaResumo { id: string; codigo: string }`; add `reserva?: OrcamentoReservaResumo | null` to `Orcamento`; change `UpdateOrcamentoPayload.status` to `OrcamentoStatusEditavel`; add `export interface ConverterOrcamentoPayload { quarto_id: string }` (types only, per `contracts/shared_types.md`).
- [X] T002 [PROD] In `packages/.contracts/src/reservas.ts` add `orcamento_id: string | null` to `Reserva`. Run `pnpm --filter api exec tsc --noEmit` and `pnpm --filter web exec tsc --noEmit` and fix only type errors caused by T001/T002 (e.g. web fixtures in `packages/web/src/mocks/reservas/reservas_handlers.ts` get `orcamento_id: null`).

---

## Phase 2: Foundational (data model, shared API pieces)

**Blocks all user stories.**

- [X] T003 [PROD] In `packages/api/src/prisma/schema.prisma`: add to `Reserva` `orcamento_id String? @unique` and `orcamento Orcamento? @relation(fields: [orcamento_id], references: [id], onDelete: Restrict)`; add to `Orcamento` the back-relation `reserva Reserva?`. Create `packages/api/src/prisma/migrations/20261124130000_add_orcamento_id_to_reservas/migration.sql` with `ALTER TABLE "reservas" ADD COLUMN "orcamento_id" TEXT;`, `CREATE UNIQUE INDEX "reservas_orcamento_id_key" ON "reservas"("orcamento_id");` and the FK `ALTER TABLE "reservas" ADD CONSTRAINT "reservas_orcamento_id_fkey" FOREIGN KEY ("orcamento_id") REFERENCES "orcamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;` (no backfill). Run `pnpm --filter api exec prisma generate`.
- [X] T004 [TEST] In `packages/api/src/core/entities/orcamento.spec.ts` add: (a) entity accepts `status: 'convertido'`; (b) `reserva` defaults to `null` and exposes `{ id, codigo }` when given; (c) `pode_ser_convertido` is `true` for `pendente`/`aprovado` and `false` for `cancelado`/`expirado`/`convertido`; (d) `esta_convertido` is `true` only for `convertido`. Fails until T005.
- [X] T005 [PROD] In `packages/api/src/core/entities/orcamento.ts` add `reserva?: { id: string; codigo: string } | null` (default `null`) and getters `pode_ser_convertido` / `esta_convertido` using a named constant `STATUS_CONVERSIVEIS = ['pendente', 'aprovado']`. In `packages/api/src/core/entities/reserva.ts` add `orcamento_id?: string | null` (default `null`).
- [X] T006 [PROD] In `packages/api/src/core/errors/orcamento_errors.ts` add `OrcamentoNaoConversivelError` (default message "Somente orçamentos pendentes ou aprovados podem ser convertidos em reserva.") and `OrcamentoConvertidoError(message: string)`.
- [X] T007 [PROD] Repository interfaces: in `packages/api/src/core/repositories/orcamentos/orcamento_repository.ts` add `marcar_como_convertido(id: string, hotel_id: string): Promise<Orcamento>` and type `UpdateOrcamentoData.status` as `OrcamentoStatusEditavel`; in `packages/api/src/core/repositories/reservas/reserva_repository.ts` add `orcamento_id?: string | null` to `CreateReservaData` (doc: "throws OrcamentoNaoConversivelError if a reservation already references this orcamento_id").
- [X] T008 [P] [PROD] In-memory fakes: `packages/api/src/core/repositories/orcamentos/in-memory/in_memory_orcamento_repository.ts` implements `marcar_como_convertido` (scoped by `hotel_id`) and lets tests set `reserva` on stored quotes; `packages/api/src/core/repositories/reservas/in-memory/in_memory_reserva_repository.ts` stores `orcamento_id` and `create` throws `OrcamentoNaoConversivelError` when another stored reservation has the same non-null `orcamento_id`.
- [X] T009 [P] [PROD] Prisma implementations: `packages/api/src/core/repositories/orcamentos/implementation/postgres_orcamento_repository.ts` includes `reserva: { select: { id: true, codigo: true } }` in `find_by_id`, `find_by_token_publico` and `list`, maps it to the entity, and implements `marcar_como_convertido` with `where: { id, hotel_id }`; `packages/api/src/core/repositories/reservas/implementation/postgres_reserva_repository.ts` persists/maps `orcamento_id` and catches Prisma `P2002` whose target includes `orcamento_id`, rethrowing `OrcamentoNaoConversivelError`.
- [X] T010 [PROD] Extract `reserva_to_response` from `packages/api/src/routes/reservas/reservas_routes.ts` into exported `packages/api/src/routes/reservas/reserva_response.ts`, add `orcamento_id: r.orcamento_id ?? null`, import it back in `reservas_routes.ts`; add `orcamento_id: z.string().nullable()` to `reserva_response_schema` in `packages/api/src/schemas/reservas/reservas_schema.ts`. Run `pnpm --filter api exec vitest run src/routes/reservas/reservas_routes.spec.ts` (must stay green).
- [X] T011 [PROD] In `packages/api/src/schemas/orcamentos/orcamentos_schema.ts`: `list_orcamentos_query_schema.status` → enum with all five statuses; `update_orcamento_body_schema.status` keeps the four editable values (so `convertido` → 400); add `reserva: z.object({ id: z.string(), codigo: z.string() }).nullable()` to `orcamento_response_schema` and include `reserva: o.reserva ?? null` in `orcamento_to_response` in `packages/api/src/routes/orcamentos/orcamentos_routes.ts`; add `converter_orcamento_body_schema = z.object({ quarto_id: z.string().uuid() })` and `orcamento_conversao_conflito_response_schema = z.object({ message: z.string(), alternativas: z.array(quarto_disponivel_schema).optional() })` (import `quarto_disponivel_schema` from the reservas schema). Export inferred types.
- [X] T012 [P] [TEST] MSW foundations in `packages/web/src/mocks/orcamentos/orcamentos_handlers.ts`: exported fixtures `orcamento_pendente_fixture` (category `cat-luxo`, 2 adults, 1 child, 1 pet, coupon `PROMO10`, future dates, `reserva: null`), `orcamento_aprovado_fixture`, `orcamento_cancelado_fixture`, `orcamento_convertido_fixture` (`reserva: { id: 'res-1', codigo: 'RES-0001' }`), `reserva_convertida_fixture` (`Reserva` with `codigo: 'RES-0042'`, `orcamento_id` = pending fixture id); `orcamento_conflito_fixture` (id `orc-conflito`, `pendente`, category `cat-luxo`); handlers `GET ${BASE_URL}/orcamentos` (paged list of the five fixtures), `GET ${BASE_URL}/orcamentos/:id`, `POST ${BASE_URL}/orcamentos/:id/converter` (201 `reserva_convertida_fixture`; for id `orc-conflito` 409 `{ message: 'A suíte selecionada já possui reserva no período informado.', alternativas: [<room 102>] }`). In `packages/web/src/mocks/reservas/reservas_handlers.ts` make `GET ${BASE_URL}/reservas/disponibilidade` return rooms of `cat-luxo` (`101`, `102`) and `cat-standard` (`201`). Keep existing handlers working; ensure registration in `packages/web/src/mocks/handlers.ts`.
- [X] T013 [PROD] In `packages/web/src/api/orcamentos.service.ts` add `converter: (id: string, data: ConverterOrcamentoPayload) => api.post<Reserva>(\`/orcamentos/${id}/converter\`, data).then(r => r.data)`.

**Checkpoint**: contracts, schema, repositories and fixtures ready.

---

## Phase 3: User Story 1 - Converter um orçamento em reserva (P1) MVP

**Goal**: Staff convert a pending/approved quote into an `a_confirmar` reservation with the quoted price.

**Independent Test**: spec US1 Independent Test.

### Tests (write first, must fail)

- [X] T014 [P] [US1] [TEST] Create `packages/api/src/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case.spec.ts` (in-memory orcamento, lead, reserva, reserva hospede, quarto, regime, parceiro, tarifario repos; clock `() => '2026-11-24'`) happy-path cases: (a) `pendente` quote → returns reservation with lead holder data, chosen room, quote regime/parceiro/dates/adults/children, `valor_total` = quote total with 2 decimals (e.g. quote `'1500'` → `'1500.00'`), `detalhamento_diarias` equal to `detalhamento_noites`, `status 'a_confirmar'`, generated `codigo`, `orcamento_id` = quote id; (b) `aprovado` quote converts too; (c) guest slots = adults + children with slot 1 = holder name/phone/email; (d) status history created with `null → 'a_confirmar'` and the given `user_id`; (e) quote is now `convertido`; (f) notes = quote notes + `\nPets: 1` + `\nCupom: PROMO10`; notes without pets/coupon unchanged; empty notes with pets → `Pets: 1` only; (g) quote check-in equal to today is allowed; (h) lead with empty email → `titular_email null`. Fails until T019.
- [X] T015 [P] [US1] [TEST] Create `packages/api/src/routes/orcamentos/orcamentos_conversao_routes.spec.ts` following the setup of `orcamentos_routes.spec.ts` (mock `@/lib/prisma` and every Postgres repo module used by `orcamentos_routes.ts`, including reserva/reserva hospede/quarto, returning in-memory instances; JWT for `hotel-123`, `userId 'user-1'`): `POST /orcamentos/:id/converter` with valid `quarto_id` → 201 with `codigo`, `status 'a_confirmar'`, `orcamento_id`; a following `GET /orcamentos/:id` returns `status 'convertido'` and `reserva: { id, codigo }`; `GET /orcamentos` items include `reserva` (null for others). Fails until T020.
- [X] T016 [P] [US1] [TEST] Create `packages/web/src/hooks/use_quartos_disponiveis_orcamento.spec.tsx` (MSW + QueryClient wrapper): with `orcamento_pendente_fixture` returns only rooms `101`, `102` (category `cat-luxo`) and sends `check_in`, `check_out`, `regime_alimentacao_id`, `pessoas=3`, `parceiro_id` (assert via handler request capture); with `null` does not request. Create `packages/web/src/hooks/use_converter_orcamento.spec.tsx`: mutation posts `{ quarto_id }` to `/orcamentos/:id/converter`, resolves with the reservation, and invalidates `['orcamentos']` and `['reservas']`. Fails until T021.
- [X] T017 [P] [US1] [TEST] Create `packages/web/src/components/orcamentos/modal_converter_orcamento.spec.tsx` (MSW, `render_with_providers` from `src/tests/utils/`): shows title "Converter orçamento em reserva" and the summary (lead name, masked phone, email, dd/mm/aaaa dates, nights, "2 adultos", "1 criança", "1 pet", meal plan, category, quoted total in BRL); "Suíte" select lists `101` and `102` only; "Confirmar conversão" disabled until a room is chosen; confirming posts `{ quarto_id }`, shows toast "Reserva RES-0042 criada a partir do orçamento." and calls `onOpenChange(false)`; button disabled while the request is pending; empty availability shows "Nenhuma suíte disponível desta categoria para o período." with confirm disabled; availability error shows "Não foi possível carregar as suítes disponíveis.". Create `packages/web/src/components/orcamentos/orcamento_status_badge.spec.tsx`: labels Pendente/Aprovado/Cancelado/Expirado/Convertido; convertido with reserva shows "Reserva RES-0001". Fails until T022/T023.
- [X] T018 [P] [US1] [TEST] Create `packages/web/src/pages/app/reservas/orcamentos/orcamentos_conversao.spec.tsx` (MSW, router at `/reservas/orcamentos`): rows of pending and approved quotes show button "Converter em reserva"; cancelled and converted rows do not; converted row shows "Convertido" and "Reserva RES-0001" and has no edit/delete buttons (only share actions); clicking "Converter em reserva" opens the modal; after confirming, the list is refetched. Fails until T024.

### Implementation

- [X] T019 [US1] [PROD] Create `packages/api/src/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case.ts` (`ConverterOrcamentoEmReservaUseCase`, input `{ id, hotel_id, user_id?, quarto_id }`, constructor deps: `IOrcamentoRepository`, `IReservaRepository`, `IReservaHospedeRepository`, `IQuartoRepository`, `IRegimeAlimentacaoRepository`, `IParceiroComercialRepository`, `ConsultarDisponibilidadeUseCase`, `obter_data_hoje: () => string`). Follow the order in plan "Implementation Notes"; reuse `normalize_valor_diaria` from `core/entities/tarifario.ts` for `valor_total`; create `packages/api/src/core/services/observacoes_conversao_service.ts` with pure `montar_observacoes_conversao({ observacoes, quantidade_pets, cupom_desconto })` (lines joined by `\n`, `null` when empty). Token FNRH: `randomBytes(24).toString('base64url')`. Makes T014 green.
- [X] T020 [US1] [PROD] In `packages/api/src/routes/orcamentos/orcamentos_routes.ts` instantiate `ReservaRepository`, `ReservaHospedeRepository`, `QuartoRepository`, `ConsultarDisponibilidadeUseCase` and the new use case (clock `() => new Date().toISOString().slice(0, 10)`); add `POST /orcamentos/:id/converter` with `onRequest: [app.authenticate]`, params `orcamento_params_schema`, body `converter_orcamento_body_schema`, responses 201 `reserva_response_schema`, 400/401/404 `error_response_schema`, 409 `orcamento_conversao_conflito_response_schema`; pass `hotel_id: request.user.hotelId`, `user_id: request.user.userId`; reply with `reserva_to_response` from `routes/reservas/reserva_response.ts`. Error mapping per `contracts/api_endpoints.md`. Makes T015 green.
- [X] T021 [P] [US1] [PROD] Create `packages/web/src/hooks/use_quartos_disponiveis_orcamento.ts` and `packages/web/src/hooks/use_converter_orcamento.ts` per `contracts/web_ui.md`. Makes T016 green.
- [X] T022 [P] [US1] [PROD] Create `packages/web/src/components/orcamentos/orcamento_status_badge.tsx` (`Badge` from `@hotelmind/ui`; variants pendente `secondary`, aprovado `default`, cancelado `destructive`, expirado `outline`, convertido `default`; second line "Reserva {codigo}" when `reserva`).
- [X] T023 [US1] [PROD] Create `packages/web/src/components/orcamentos/modal_converter_orcamento.tsx` (`Dialog`, `Select`, `Button`, `Skeleton` from `@hotelmind/ui`; uses T021 hooks; Sonner toasts) per `contracts/web_ui.md`. Makes T017 green.
- [X] T024 [US1] [PROD] In `packages/web/src/pages/app/reservas/orcamentos/index.tsx`: replace the inline status Badge with `OrcamentoStatusBadge`; add the "Converter em reserva" icon button (`CalendarCheck`, `aria-label` and `title` "Converter em reserva") for `pendente`/`aprovado`; hide edit and delete for `convertido`; hold the selected quote in `useState` and render `ModalConverterOrcamento`. Makes T018 green.
- [X] T025 [US1] [TEST] Create `packages/web/src/tests/orcamentos/converter_orcamento.e2e.ts` (Playwright, `VITE_E2E_MOCKS=true`): log in with the existing E2E login helper/pattern from `packages/web/src/tests/reservas/reservas.e2e.ts`, open `/reservas/orcamentos`, click "Converter em reserva" on the pending quote, select room `101`, confirm, expect toast "Reserva RES-0042 criada a partir do orçamento." and the modal closed.

**Checkpoint**: US1 deliverable (MVP).

---

## Phase 4: User Story 2 - Regras de bloqueio e erros (P1)

**Goal**: Invalid conversions are rejected with no side effects.

**Independent Test**: spec US2 Independent Test.

### Tests (write first, must fail)

- [X] T026 [P] [US2] [TEST] Extend `packages/api/src/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case.spec.ts`, each case asserting no reservation created and quote unchanged: `cancelado`/`expirado`/`convertido` → `OrcamentoNaoConversivelError`; check-in `'2026-11-23'` with clock `'2026-11-24'` → `OrcamentoValidationError` "Não é possível converter um orçamento com check-in no passado."; room of another category → `ReservaValidationError` "A suíte selecionada não pertence à categoria do orçamento."; unknown room → "Suíte (quarto) não encontrada."; inactive room (`status 'N'`) → "A suíte selecionada está inativa."; capacity smaller than adults + children → capacity message; inactive meal plan and inactive partner → messages from `CriarReservaUseCase`; overlapping reservation on the room → `ReservaConflitoError` with ≤ 5 `alternativas`; second conversion of the same quote after a reservation with that `orcamento_id` already exists (simulate the race by inserting it directly into the in-memory reserva repo while the quote is still `pendente`) → `OrcamentoNaoConversivelError` and only one reservation exists.
- [X] T027 [P] [US2] [TEST] Extend `packages/api/src/routes/orcamentos/orcamentos_conversao_routes.spec.ts`: no token → 401; body `{}` and `{ quarto_id: 'x' }` → 400; cancelled quote → 409 body `{ message }` without `alternativas`; already converted → 409; occupied room → 409 with `alternativas` array; past check-in → 400; room of other category → 400; unknown quote id → 404 "Orçamento não encontrado.".
- [X] T028 [P] [US2] [TEST] Extend `packages/web/src/components/orcamentos/modal_converter_orcamento.spec.tsx` with `server.use` overrides: 409 with `alternativas` → error toast with server message, modal stays open, selection cleared, availability refetched; 409 without `alternativas` → error toast, `onOpenChange(false)`; 400 → error toast with server message, modal stays open.

### Implementation

- [X] T029 [US2] [PROD] Complete rejection rules and error mapping in `packages/api/src/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case.ts` and `packages/api/src/routes/orcamentos/orcamentos_routes.ts` (`OrcamentoNaoConversivelError` → 409 `{ message }`; `ReservaConflitoError` → 409 `{ message, alternativas }`; `OrcamentoValidationError`/`ReservaValidationError` → 400; `OrcamentoNotFoundError` → 404). Makes T026/T027 green.
- [X] T030 [US2] [PROD] Implement the error branches in `packages/web/src/components/orcamentos/modal_converter_orcamento.tsx` (read `message`/`alternativas` from the Axios error response at the boundary with type narrowing). Makes T028 green.
- [X] T031 [US2] [TEST] Extend `packages/web/src/tests/orcamentos/converter_orcamento.e2e.ts` with a scenario that overrides the converter handler to 409 with `alternativas` (uses the `orc-conflito` fixture from T012, whose converter call returns 409) and asserts the error toast "A suíte selecionada já possui reserva no período informado." with the modal still open.

**Checkpoint**: US1 + US2 robust.

---

## Phase 5: User Story 3 - Orçamento convertido bloqueado e vinculado (P2)

**Goal**: Converted quotes are read-only, undeletable and linked to the reservation.

**Independent Test**: spec US3 Independent Test.

### Tests (write first, must fail)

- [X] T032 [P] [US3] [TEST] In `packages/api/src/core/usecases/orcamentos/orcamentos_gestao_use_cases.spec.ts` add: editing a `convertido` quote → `OrcamentoConvertidoError` "Orçamentos convertidos em reserva não podem ser alterados." and quote unchanged; deleting a `convertido` quote with `reserva.codigo 'RES-0001'` → `OrcamentoConvertidoError` "Este orçamento foi convertido na reserva RES-0001 e não pode ser excluído." and quote still stored.
- [X] T033 [P] [US3] [TEST] Extend `packages/api/src/routes/orcamentos/orcamentos_conversao_routes.spec.ts`: `PUT /orcamentos/:id` on converted quote → 409; `DELETE /orcamentos/:id` on converted quote → 409; `PUT` with body `status: 'convertido'` on a pending quote → 400; `GET /orcamentos?status=convertido` returns only converted quotes; `GET /orcamentos/publico/:token` of a converted quote → 200 with `status 'convertido'`. In `packages/api/src/routes/reservas/reservas_routes.spec.ts` add: reservation payloads include `orcamento_id` (`null` for a reservation created via `POST /reservas`).
- [X] T034 [P] [US3] [TEST] Web: in `packages/web/src/pages/app/reservas/orcamentos/orcamentos_pages.spec.tsx` add: opening `/reservas/orcamentos/{convertido id}/editar` shows toast "Orçamentos convertidos não podem ser editados." and navigates to the list; the edit status select does not offer "Convertido". In `packages/web/src/pages/public/orcamento/orcamento_publico_page.spec.tsx` add: a converted public quote shows "Convertido em reserva" and no "Reservar Agora" button (add a converted public fixture/token to `orcamentos_handlers.ts`).

### Implementation

- [X] T035 [US3] [PROD] In `packages/api/src/core/usecases/orcamentos/editar_orcamento_use_case.ts` and `excluir_orcamento_use_case.ts` throw `OrcamentoConvertidoError` when `existing.esta_convertido` (messages above); in `packages/api/src/routes/orcamentos/orcamentos_routes.ts` map it to 409 on `PUT` and `DELETE` (add `409: error_response_schema`). Makes T032/T033 green.
- [X] T036 [P] [US3] [PROD] In `packages/web/src/pages/app/reservas/orcamentos/[id]/editar.tsx` redirect converted quotes (toast + `navigate('/reservas/orcamentos')`), keep the status schema/select on the four editable values (type with `OrcamentoStatusEditavel`).
- [X] T037 [P] [US3] [PROD] In `packages/web/src/pages/public/orcamento/index.tsx` show "Convertido em reserva" and hide the "Reservar Agora" footer when `status === 'convertido'`. Makes T034 green.
- [X] T038 [US3] [TEST] Extend `packages/web/src/tests/orcamentos/converter_orcamento.e2e.ts`: the converted quote row shows "Convertido" and "Reserva RES-0001" with no "Converter em reserva", edit or delete buttons.

---

## Phase 6: User Story 4 - Isolamento entre hotéis (P1)

**Goal**: No cross-hotel conversion.

**Independent Test**: spec US4 Independent Test.

- [X] T039 [P] [US4] [TEST] In `packages/api/src/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case.spec.ts` add: quote of `hotel-A` requested with `hotel_id 'hotel-B'` → `OrcamentoNotFoundError`, no reservation in either hotel; hotel-B quote with a room of hotel-A → "Suíte (quarto) não encontrada."; created reservation has `hotel_id` of the input.
- [X] T040 [P] [US4] [TEST] In `packages/api/src/routes/orcamentos/orcamentos_conversao_routes.spec.ts` add: JWT of `hotel-B` converting a `hotel-123` quote → 404 and reservations repo unchanged; body containing `hotel_id: 'hotel-B'` with a hotel-123 JWT → reservation created with `hotel_id 'hotel-123'`; hotel-123 quote with a room seeded for another hotel → 400.
- [X] T041 [US4] [PROD] Fix any failure from T039/T040 in `packages/api/src/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case.ts` / `packages/api/src/routes/orcamentos/orcamentos_routes.ts` (every repository call must receive `hotel_id` from the JWT).

---

## Phase 7: Polish

- [X] T042 [PROD] Run `pnpm biome check --write packages/.contracts packages/api packages/web` and fix remaining issues.
- [X] T043 [PROD] Run the feature specs listed in `specs/039-quote-to-reservation/quickstart.md` (and `pnpm --filter api exec tsc --noEmit`, `pnpm --filter web exec tsc --noEmit`); all green.

---

## Dependencies & Execution Order

- Phase 1 (T001-T002) → Phase 2 (T003-T013) → user stories.
- US1 (T014-T025) is the MVP. US2 extends the same use case/route/modal files, so it starts after T019/T020/T023. US3 depends only on Phase 2 (can run in parallel with US1 on different files, except `orcamentos_routes.ts` edits which must be serialized with T020/T029). US4 depends on T019/T020.
- Within each story: [TEST] tasks first (seen failing), then [PROD].
- T010 must precede T020 (serializer reuse).

## Parallel Examples

- Phase 2: T008 ∥ T009 ∥ T012 (after T007).
- US1 tests: T014 ∥ T015 ∥ T016 ∥ T017 ∥ T018.
- US1 prod: T021 ∥ T022 (then T023 → T024).
- US3 tests: T032 ∥ T033 ∥ T034; prod T036 ∥ T037.

## Implementation Strategy

1. Contracts + foundation, then US1 → demoable MVP (convert from the list).
2. US2 hardens the rules; US4 proves isolation (both required before release).
3. US3 locks converted quotes and public page.
4. Biome + feature specs.
