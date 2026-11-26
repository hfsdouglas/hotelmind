# Tasks: Desconto por diárias, limite por grupo e autorização master

**Input**: [spec.md](spec.md), [plan.md](plan.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md)
**Legend**: `[TEST]` = writes tests/fakes/mocks (qa-tester); `[PROD]` = production code (fullstack-specialist). `[P]` = parallelizable. TDD: every [TEST] task precedes its [PROD] counterpart and must fail first. Paths relative to repo root; `API=packages/api/src`, `WEB=packages/web/src`, `CT=packages/.contracts/src`.

## Phase 1: Contracts (blocks everything)

- [X] T001 [PROD] Create `packages/.contracts/src/desconto.ts` with `DescontoTipo = 'percentual' | 'valor'`, `DescontoGeralInput {tipo, valor}`, `DescontoDiariaInput {data, desconto_percentual}`, `PoliticaDesconto {master, desconto_ilimitado, limite_desconto}`, `AutorizacaoDescontoPayload {master_user_id, senha}`, `AutorizacaoDescontoResponse {token, expira_em}`, `MasterUsuarioResumo {id, nome_completo}`; export from the contracts index.
- [X] T002 [P] [PROD] Update `packages/.contracts/src/grupos.ts`: `Grupo` + create/update payloads gain `limite_desconto: number` (0..100) and `permite_desconto_ilimitado: boolean`.
- [X] T003 [P] [PROD] Update `packages/.contracts/src/auth.ts`: `AuthUser` gains `master: boolean`, `desconto_ilimitado: boolean`, `limite_desconto: number`.
- [X] T004 [P] [PROD] Update `packages/.contracts/src/reservas.ts` (`DiariaReserva` + `valor_bruto`, `desconto_percentual`, `valor_liquido`; `Reserva` + `valor_bruto_total`, `desconto_tipo`, `desconto_valor`, `valor_desconto_total`, `cupom_desconto`, `desconto_autorizado_por_id`; create/edit payloads + `desconto_geral?`, `descontos_diarias?`, `cupom_desconto?`, `autorizacao_desconto_token?`) and `packages/.contracts/src/orcamentos.ts` (same for `NoiteCalculadaOrcamento`/`Orcamento`/payloads).

## Phase 2: Data model and shared backend foundation

- [X] T005 [PROD] Edit `packages/api/src/prisma/schema.prisma` (path `packages/api/src/prisma/schema.prisma`) and add a migration per data-model.md: Grupo `limite_desconto Decimal(5,2) @default(0)`, `permite_desconto_ilimitado Boolean @default(false)`; Reserva/Orcamento discount columns; `Reserva.cupom_desconto VarChar(50)?`; `desconto_autorizado_por_id String?`; backfill existing rows (bruto = total, discount 0).
- [X] T006 [TEST] Write failing `packages/api/src/core/services/desconto_service.spec.ts`: percentage per night in cents; R$ distributed proportionally with remainder on last night summing exactly; R$ > gross rejected; 0%/100%; mean of rows (2 decimals); effective % per night; sum(liquido) == total.
- [X] T007 [PROD] Implement `packages/api/src/core/services/desconto_service.ts` (pure, cents) and error `packages/api/src/core/errors/desconto_errors.ts` (`DescontoInvalidoError` 422, `DescontoExcedeLimiteError` 403 code `DESCONTO_EXCEDE_LIMITE`).
- [ ] T008 [TEST] Extend `packages/api/src/core/services/tarifario_pricing_service.spec.ts`: `calcular_reserva` still returns gross per night/valor_total unchanged (regression) and exposes cents helper used by DescontoService.
- [X] T009 [TEST] Write failing `packages/api/src/core/usecases/auth/resolve_politica_desconto_use_case.spec.ts` with in-memory group/user repos: no groups = limit 0; master group = unlimited; permite_desconto_ilimitado = unlimited; several groups = unlimited if any else max limit; groups of another hotel ignored.
- [X] T010 [PROD] Implement `packages/api/src/core/usecases/auth/resolve_politica_desconto_use_case.ts`.
- [X] T011 [TEST] Write failing `packages/api/src/core/services/desconto_autorizacao_service.spec.ts`: issues token with claims hotel_id/solicitante_id/master_id TTL 5 min; rejects expired, tampered, other hotel, other requester.
- [X] T012 [PROD] Implement `packages/api/src/core/services/desconto_autorizacao_service.ts` (signing via existing JWT infra adapter injected through an interface).
- [X] T013 [TEST] Write failing `packages/api/src/core/usecases/auth/autorizar_desconto_use_case.spec.ts` and `packages/api/src/core/usecases/users/listar_masters_use_case.spec.ts`: correct password returns token; wrong 401; non-master or other-hotel user 404; 6th failure in 15 min 429; list only returns masters of the JWT hotel with id/nome only; password never in output.
- [X] T014 [PROD] Implement `packages/api/src/core/usecases/auth/autorizar_desconto_use_case.ts` and `packages/api/src/core/usecases/users/listar_masters_use_case.ts` (extend `packages/api/src/core/repositories/users/user.repository.ts`, `in-memory/in_memory_user_repository.ts` and the Prisma implementation accordingly).
- [X] T015 [TEST] Write failing route specs: `packages/api/src/routes/auth/web/auth_routes.spec.ts` (POST `/auth/autorizacoes-desconto`; login/session returns `master`, `desconto_ilimitado`, `limite_desconto`), `packages/api/src/routes/users/users_routes.spec.ts` (GET `/users/masters`, cross-hotel isolation).
- [X] T016 [PROD] Add Zod schemas `packages/api/src/schemas/auth/web/autorizacao_desconto_schema.ts`, update routes `packages/api/src/routes/auth/web/auth_routes.ts`, `packages/api/src/routes/users/users_routes.ts`, and `packages/api/src/core/usecases/auth/login_use_case.ts` to include the policy in the session user.

## Phase 3: US4 - Limite Desc. e Permissões no grupo (P2, but required by US5/US6)

**Independent test**: create/edit a group with limit 15 + permission; values persist and are returned.

- [X] T017 [TEST] [US4] Extend `packages/api/src/core/entities/grupo.spec.ts` (defaults 0/false, range 0..100, 2 decimals), `packages/api/src/core/usecases/groups/{create,update,get,list}_group_use_case.spec.ts` (persist/return fields; update of another hotel's group 404; delete with dependent users 409 regression), `packages/api/src/routes/groups/groups_routes.spec.ts` (400 out of range, response shape).
- [X] T018 [PROD] [US4] Update `packages/api/src/core/entities/grupo.ts`, group repositories (`packages/api/src/core/repositories/groups/` interface, in-memory, Prisma), use cases in `packages/api/src/core/usecases/groups/`, schemas `packages/api/src/schemas/groups/{create,update,list}_group_schema.ts`, `packages/api/src/routes/groups/groups_routes.ts`.
- [X] T019 [TEST] [US4] Write failing `packages/web/src/components/grupos/grupo_limite_desconto_field.spec.tsx` and `packages/web/src/components/grupos/grupo_permissoes_section.spec.tsx`; extend `packages/web/src/pages/app/grupos/novo.spec.tsx`, `packages/web/src/pages/app/grupos/editar.spec.tsx`, `packages/web/src/schemas/grupos/` schema cases and MSW `packages/web/src/mocks/grupos/grupos_handlers.ts` (new fields).
- [X] T020 [PROD] [US4] Create `packages/web/src/components/grupos/grupo_limite_desconto_field.tsx` ("Limite Desc. (%)", 0..100, default 0) and `packages/web/src/components/grupos/grupo_permissoes_section.tsx` (section "Permissões", checkbox "Os usuários podem conceder desconto ilimitado no orçamento e na reserva"); update `packages/web/src/schemas/grupos/grupo_schema.ts`, `packages/web/src/api/grupos.service.ts`, `packages/web/src/pages/app/grupos/novo.tsx`, `packages/web/src/pages/app/grupos/[id]/editar.tsx`.
- [X] T021 [TEST] [US4] E2E `packages/web/src/tests/grupos/grupos_desconto.e2e.ts`: create group with limit and permission, reopen and verify; hotel B group not editable.

## Phase 4: US1 - Pets e label de crianças (P1)

**Independent test**: form with `aceita_pets` false/true and `limite_idade_crianca_gratis` 7.

- [X] T022 [TEST] [US1] Extend `packages/api/src/core/usecases/reservas/criar_reserva_use_case.spec.ts` and `packages/api/src/core/usecases/orcamentos/orcamentos_use_cases.spec.ts`: pets > 0 with `aceita_pets=false` rejected 422; accepted when true.
- [X] T023 [PROD] [US1] Enforce in `packages/api/src/core/usecases/reservas/criar_reserva_use_case.ts`, `editar_reserva_use_case.ts`, `packages/api/src/core/usecases/orcamentos/criar_orcamento_use_case.ts`, `editar_orcamento_use_case.ts` (hotel config from JWT hotel).
- [X] T024 [TEST] [US1] Extend `packages/web/src/components/reservas/nova_reserva_form_fields.spec.tsx`, `packages/web/src/components/reservas/modal_nova_reserva.spec.tsx`, `packages/web/src/pages/app/reservas/nova.spec.tsx`, `packages/web/src/pages/app/reservas/orcamentos/orcamentos_pages.spec.tsx` (MSW hotel-configuracao): pets hidden by default/while loading/when false and payload `quantidade_pets = 0`; shown when true; label "Crianças (grátis até 7 anos)"; fallback "Crianças".
- [X] T025 [PROD] [US1] Update `packages/web/src/components/reservas/nova_reserva_form_fields.tsx` (pets conditional, label) and the inline form in `packages/web/src/pages/app/reservas/orcamentos/novo.tsx` using `packages/web/src/hooks/use_hotel_configuracao.ts`.
- [X] T026 [TEST] [US1] E2E `packages/web/src/tests/reservas/reservas_pets_criancas.e2e.ts` (and quote variant in `packages/web/src/tests/orcamentos/`).

## Phase 5: US2 + US3 - Grid de diárias, desconto geral e cupom (P1)

**Independent test**: 3-night stay, per-row 10% then general 10% and R$ 60,00 on R$ 600,00.

- [X] T027 [TEST] [US2] Extend `packages/api/src/core/usecases/reservas/criar_reserva_use_case.spec.ts`, `editar` equivalent, `packages/api/src/core/usecases/orcamentos/orcamentos_use_cases.spec.ts`, `orcamentos_gestao_use_cases.spec.ts`, `converter_orcamento_em_reserva_use_case.spec.ts`, `packages/api/src/core/entities/{reserva,orcamento}.spec.ts`: server recomputes gross (client value ignored), applies per-night %, general % and general R$, persists per-night bruto/desconto/liquido and totals, cupom stored on Reserva, discount > gross 422, unknown `data` in `descontos_diarias` 422, conversion copies discounts, cross-hotel isolation.
- [X] T028 [PROD] [US2] Update entities `packages/api/src/core/entities/{reserva,orcamento}.ts`, repositories (interfaces, in-memory, Prisma) in `packages/api/src/core/repositories/reservas/` and `orcamentos/`, use cases `criar_reserva`, `editar_reserva`, `criar_orcamento`, `editar_orcamento`, `converter_orcamento_em_reserva`, response mapper `packages/api/src/routes/reservas/reserva_response.ts`, schemas `packages/api/src/schemas/reservas/reservas_schema.ts` and `packages/api/src/schemas/orcamentos/orcamentos_schema.ts`, routes `packages/api/src/routes/reservas/reservas_routes.ts`, `packages/api/src/routes/orcamentos/orcamentos_routes.ts`.
- [X] T029 [TEST] [P] [US2] Route specs `packages/api/src/routes/reservas/reservas_routes.spec.ts`, `packages/api/src/routes/orcamentos/orcamentos_routes.spec.ts`: payload validation (0..100, 2 decimals, tipo enum), response shape, 404 for other hotel's ids.
- [X] T030 [TEST] [US2] Write failing `packages/web/src/hooks/use_desconto_diarias.spec.ts`: row % edit, general % overwrites rows, mean of rows, R$ proportional + remainder, R$ > gross invalid, toggle conversion keeps net, reset when dates/suite change.
- [X] T031 [PROD] [US2] Implement `packages/web/src/hooks/use_desconto_diarias.ts` (cents math mirroring server).
- [X] T032 [TEST] [US2] Write failing component specs with MSW: `packages/web/src/components/reservas/grade_diarias.spec.tsx` (columns Tarifário, Início (diária), Término (diária), Vl. bruto (R$), Desc. (%), Vl. líquido (R$); empty state; input validation), `packages/web/src/components/reservas/desconto_geral_field.spec.tsx` (double button R$|%, cupom beside it).
- [X] T033 [PROD] [US2] Create `packages/web/src/components/reservas/grade_diarias.tsx` and `packages/web/src/components/reservas/desconto_geral_field.tsx` (cupom field beside; uses `packages/ui` primitives).
- [X] T034 [TEST] [US3] Extend `packages/web/src/components/reservas/nova_reserva_form_fields.spec.tsx`, `packages/web/src/pages/app/reservas/nova.spec.tsx`, `packages/web/src/pages/app/reservas/orcamentos/orcamentos_pages.spec.tsx`, `packages/web/src/components/reservas/modal_nova_reserva.spec.tsx`: section placement (grid after suite list, coupon moved below grid), suite list and gross unchanged, payload includes `desconto_geral`, `descontos_diarias`, `cupom_desconto`; update schemas specs for `packages/web/src/schemas/reservas/reserva.schema.ts` and `packages/web/src/schemas/orcamentos/orcamento.schema.ts`; MSW handlers in `packages/web/src/mocks/reservas/`, `packages/web/src/mocks/orcamentos/`.
- [X] T035 [PROD] [US3] Integrate into `packages/web/src/components/reservas/nova_reserva_form_fields.tsx` and `packages/web/src/pages/app/reservas/orcamentos/novo.tsx` (move coupon), update `packages/web/src/schemas/reservas/reserva.schema.ts`, `packages/web/src/schemas/orcamentos/orcamento.schema.ts`, `packages/web/src/api/reservas.service.ts`, `packages/web/src/api/orcamentos.service.ts`, `packages/web/src/hooks/use_nova_reserva_form.ts`, pages `packages/web/src/pages/app/reservas/nova.tsx`, `packages/web/src/components/reservas/modal_nova_reserva.tsx`; show discounts in detail views `reserva_resumo_card.tsx` if they render totals.
- [X] T036 [TEST] [US3] E2E `packages/web/src/tests/reservas/reservas_desconto_diarias.e2e.ts` and `packages/web/src/tests/orcamentos/orcamentos_desconto_diarias.e2e.ts`.

## Phase 6: US5 + US6 - Limite, modal master e ilimitado (P2)

**Independent test**: limit 10, type 25%, blur, modal, master password; master user sees no modal.

- [X] T037 [TEST] [US5] Extend create/edit reserva and orçamento use-case specs and route specs: discount above effective limit without token 403 `DESCONTO_EXCEDE_LIMITE`; valid token accepted and `desconto_autorizado_por_id` stored; expired/other-hotel/other-user token 403; master and unlimited-permission users need no token; exactly-at-limit allowed; R$ mode compared by effective %; conversion of quote does not re-require authorization.
- [X] T038 [PROD] [US5] Wire `ResolvePoliticaDescontoUseCase` + `DescontoAutorizacaoService` into `criar_reserva`, `editar_reserva`, `criar_orcamento`, `editar_orcamento` use cases and routes (policy resolved from authenticated user's groups, hotel from JWT).
- [X] T039 [TEST] [US5] Write failing `packages/web/src/hooks/use_politica_desconto.spec.ts` (reads session user policy), `packages/web/src/components/reservas/modal_limite_desconto.spec.tsx` (explains limit and typed discount, select of masters via MSW `GET /users/masters`, password input, wrong password error stays open, no masters message, confirm disabled, cancel clamps), `packages/web/src/api/usuarios.service` / `auth.service` MSW handlers in `packages/web/src/mocks/usuarios/`, `packages/web/src/mocks/auth/`.
- [X] T040 [PROD] [US5] Implement `packages/web/src/hooks/use_politica_desconto.ts`, `packages/web/src/components/reservas/modal_limite_desconto.tsx`, services `packages/web/src/api/usuarios.service.ts` (masters) and `packages/web/src/api/auth.service.ts` (autorizar_desconto), update `packages/web/src/hooks/use_auth.ts` session type consumption.
- [X] T041 [TEST] [US5] Extend form/page specs (`nova_reserva_form_fields.spec.tsx`, `nova.spec.tsx`, `orcamentos_pages.spec.tsx`, `modal_nova_reserva.spec.tsx`): blur out of all discount inputs above limit opens modal; focus moving between discount inputs does not; token sent on submit; master and unlimited user never see the modal; 403 on submit reopens modal.
- [X] T042 [PROD] [US5] Integrate the blur-out detection and modal into `grade_diarias.tsx`/`desconto_geral_field.tsx` containers, `nova_reserva_form_fields.tsx`, `orcamentos/novo.tsx`, and submit flow (token in payload).
- [X] T043 [TEST] [US5] E2E `packages/web/src/tests/reservas/reservas_desconto_limite.e2e.ts` (modal flow, wrong password, cancel) and `packages/web/src/tests/reservas/reservas_desconto_master.e2e.ts` (master and unlimited-permission user, cross-hotel isolation).

## Phase 7: Polish

- [X] T044 [PROD] Update `packages/api/src/db/seeds/desenvolvimento/` seeds with a master group, a limited group and a group with unlimited permission (sensible defaults), and docs in `packages/api/CLAUDE.md`/`packages/web/CLAUDE.md` only if conventions changed.
- [ ] T045 Run Biome (`pnpm biome check --write`), `pnpm --filter api test`, `pnpm --filter web test`, `pnpm --filter web test:e2e`, TypeScript builds for all packages; fix findings.

## Dependencies

Phase 1 → Phase 2 → Phases 3/4/5 (US4, US1 independent of each other; US2/US3 depend on T007) → Phase 6 (needs T010, T012, T014, T018, Phase 5) → Phase 7.

## Parallel examples

T002/T003/T004 together; T006/T009/T011 (specs) together; US1 (T022-T026) in parallel with US4 (T017-T021).

## Strategy

MVP = Phase 1-2 + US1 + US2/US3 (grid and discounts without limit). Then US4, US5/US6 to add governance.
