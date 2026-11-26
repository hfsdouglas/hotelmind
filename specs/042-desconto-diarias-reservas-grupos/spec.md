# Feature Specification: Desconto por diárias, limite de desconto por grupo e autorização master

**Feature Branch**: `042-desconto-diarias-reservas-grupos`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Nas telas de novo orçamento, nova reserva e novo grupo: pets só se o hotel aceita; label de crianças mostra idade máxima de gratuidade; grid de diárias com desconto por diária e desconto geral (R$ ou %); cupom ao lado do desconto geral; campo Limite Desc. (%) em grupos; modal de liberação por usuário master ao exceder o limite; master sem limite; seção Permissões em grupos com 'desconto ilimitado'."

**Scope**: Hotel (packages `.contracts`, `api`, `web`). Platform admin (`admin`) is not involved. Tenant data is always scoped by `hotel_id` taken from the JWT, never from the request body.

## Clarifications

### Session 2026-11-26

- Q: Which screens are touched? → A: Quote create (`orcamentos/novo`), reservation create (`reservas/nova`, shared form also used by the calendar "nova reserva" modal) and group create/edit (`grupos/novo`, `grupos/[id]/editar`). Pets, children label, diárias grid, general discount and coupon apply to quote and reservation only; "Limite Desc." and "Permissões" apply to groups only (Assumption A-1).
- Q: Is the limit enforced only in the UI? → A: No. The API enforces it too; the UI check is a convenience (A-6).
- Q: How is master release validated? → A: A hotel-scoped API endpoint verifies the chosen master user's password and returns a short-lived authorization token that the quote/reservation request must carry (A-7).
- Q: How does the web know the session user is master / unlimited? → A: The login/session user payload exposes the effective discount policy computed from the user's groups (A-5).
- Q: What does a R$ general discount mean per diária? → A: It is distributed proportionally to each diária's gross value; rounding remainder goes to the last diária (A-9).

## User Scenarios & Testing *(mandatory)*

**Actors**: Hotel user (common) creating quotes/reservations; Hotel master user (belongs to at least one group with Master = Sim); Hotel administrator maintaining groups (route access already governed by spec 006 / 038).

### User Story 1 - Pets e label de crianças conforme configuração do hotel (Priority: P1)

Nos formulários de orçamento e reserva, o campo de pets só aparece se o hotel aceita pets, e o rótulo de crianças informa até que idade a criança não paga.

**Why this priority**: Small, independent, removes invalid input today.

**Independent Test**: Render the form with MSW returning `aceita_pets: false` then `true` and `limite_idade_crianca_gratis: 7`; assert the pets field presence and label text.

**Acceptance Scenarios**:

1. **Given** hotel config `aceita_pets = false`, **When** the user opens novo orçamento or nova reserva (page or calendar modal), **Then** no pets field is rendered and the submitted payload sends `quantidade_pets = 0`.
2. **Given** `aceita_pets = true`, **When** the form renders, **Then** the pets field is shown.
3. **Given** `limite_idade_crianca_gratis = 7`, **When** the form renders, **Then** the children label reads "Crianças (grátis até 7 anos)".
4. **Given** the hotel config has not loaded yet or failed to load, **When** the form renders, **Then** the pets field is hidden and the label shows plain "Crianças".
5. **Given** a create request with `quantidade_pets > 0` while the hotel does not accept pets, **When** the API processes it, **Then** it is rejected with 422 and nothing is stored.

---

### User Story 2 - Grid de diárias com desconto por diária (Priority: P1)

Após escolher suíte/período, o usuário vê uma tabela com uma linha por diária (noite) contendo: Tarifário, Início (diária), Término (diária), Vl. bruto (R$), Desc. (%) editável e Vl. líquido (R$). Editar o desconto de uma diária recalcula o líquido dela e o total.

**Why this priority**: Core of the feature; stories 3-5 build on it.

**Independent Test**: Fill the form, load the quote of 3 nights, set 10% on the 2nd row; assert net values and total; submit and assert the stored per-diária discount.

**Acceptance Scenarios**:

1. **Given** a priced stay of 3 nights, **When** the grid renders, **Then** it has 3 rows; "Início" is the night date, "Término" is the following day, gross is the tariff value for that night and Desc. defaults to 0%.
2. **Given** a row with gross R$ 200,00, **When** the user types 10 in Desc. (%), **Then** that row's net is R$ 180,00 and the total net updates.
3. **Given** Desc. outside 0-100 or non-numeric, **When** the user types it, **Then** the input is rejected/clamped and a validation message is shown; submit is blocked.
4. **Given** the dates or suite change, **When** the grid reloads, **Then** per-diária discounts are reset to 0% and the general discount is reset.
5. **Given** the user submits, **When** the API computes pricing, **Then** the server recomputes gross from tariffs (client values are never trusted), applies the discounts and stores per-diária `desconto_percentual`, `valor_bruto`, `valor_liquido` plus totals; the response `valor_total` is the net total.
6. **Given** user of hotel A, **When** hotel B's data is queried or a hotel B id is sent, **Then** hotel A never sees or writes B's data (404/ignored; `hotel_id` from JWT only).

---

### User Story 3 - Desconto geral (R$ ou %) e cupom (Priority: P1)

Abaixo da tabela há o campo "Desconto geral" com botão duplo "R$ | %" e, ao lado, o "Cupom de desconto" (movido para depois do grid, sem alterar a lista de suítes nem o valor bruto da diária).

**Why this priority**: Required companion of the grid.

**Independent Test**: Enter 10% in the general field and assert every row shows 10%; edit one row to 20% and assert general shows the average.

**Acceptance Scenarios**:

1. **Given** the toggle on "%", **When** the user types 10, **Then** every row Desc. becomes 10 (overwriting earlier per-row values) and nets update.
2. **Given** rows with 10%, 20%, 0%, **When** the user edits per-row discounts, **Then** the general field (in "%") shows their arithmetic mean of the rows (10%) as read-only-derived value, rounded to 2 decimals.
3. **Given** the toggle on "R$" and gross total R$ 600,00, **When** the user types R$ 60,00, **Then** the discount is distributed proportionally to each row's gross (each row 10%), the last row absorbing cent rounding so that the sum equals exactly R$ 60,00.
4. **Given** R$ greater than the gross total, **When** typed, **Then** a validation error is shown and submit is blocked.
5. **Given** the user switches the toggle between R$ and %, **When** switching, **Then** the value is converted for display using the current gross total, with no change to the net total.
6. **Given** the coupon field, **When** the user types a code (max 50 chars), **Then** it is stored with the quote/reservation; it has no monetary effect in this feature (A-10) and is positioned beside the general discount, after the grid.
7. **Given** the stay has 0 nights/no price yet, **When** the form renders, **Then** the grid shows an empty state and discount inputs are disabled.

---

### User Story 4 - Limite de desconto no grupo e permissão de desconto ilimitado (Priority: P2)

No cadastro/edição de grupo há o campo "Limite Desc. (%)" (0-100, default 0) e a seção "Permissões" com o checkbox "Os usuários podem conceder desconto ilimitado no orçamento e na reserva" (default desmarcado).

**Why this priority**: Defines the policy used by stories 5-6.

**Independent Test**: Create a group with limit 15 and permission checked; reopen; assert persisted values and API response.

**Acceptance Scenarios**:

1. **Given** the "Novo grupo" form, **When** it renders, **Then** it shows "Limite Desc. (%)" with 0 and a "Permissões" section with the unchecked unlimited-discount checkbox.
2. **Given** limit 15 and permission checked, **When** saved, **Then** the group is stored with `limite_desconto = 15` and `permite_desconto_ilimitado = true`; editing shows the same values.
3. **Given** a limit outside 0-100 or more than 2 decimals, **When** saved, **Then** 400 and nothing is stored.
4. **Given** pre-existing groups, **When** the migration runs, **Then** they get limit 0 and permission false.
5. **Given** a group of hotel B, **When** hotel A updates it, **Then** 404 (tenant scoped).

---

### User Story 5 - Excedeu o limite: modal de liberação por master (Priority: P2)

Quando o usuário comum informa desconto acima do seu limite, ao sair dos inputs de desconto (blur) abre modal explicando o excesso, com select de usuários master do hotel e campo de senha. Senha válida libera o desconto; cancelar reverte.

**Why this priority**: Control mechanism; depends on 2-4.

**Independent Test**: Session user limit 10; type 25% in a row, blur; assert modal; pick master, enter password (MSW 200) and assert discount kept and submit sends the token; with MSW 401 assert error shown and discount kept blocked.

**Acceptance Scenarios**:

1. **Given** a common user with effective limit 10%, **When** they type a discount above 10% (row, general % or general R$ converted) and focus leaves all discount inputs, **Then** a modal states the limit (10%) and the typed discount, lists the hotel's master users in a select and shows a password input.
2. **Given** the modal, **When** the user selects a master and types the correct password and confirms, **Then** the modal closes, the discount is kept and the submit carries the authorization token.
3. **Given** a wrong password, **When** confirmed, **Then** the modal stays open with an error message and the discount is not released; no password is stored or logged.
4. **Given** the modal, **When** the user cancels/closes, **Then** the discounts above the limit are reverted to the limit value (rows above the limit are clamped to the limit).
5. **Given** moving focus between discount inputs (e.g. row to general), **When** focus stays inside the discount inputs, **Then** the modal does not open.
6. **Given** the hotel has no master users, **When** the modal opens, **Then** the select is empty with a message "Nenhum usuário master disponível" and the confirm is disabled.
7. **Given** a request with discount above the user's limit and no/invalid/expired token, **When** the API processes it, **Then** it is rejected with 403 `DESCONTO_EXCEDE_LIMITE` and nothing is stored.
8. **Given** a token issued for hotel A, **When** used in hotel B or by another user session, **Then** it is rejected (403).

---

### User Story 6 - Master e permissão ilimitada dispensam o limite (Priority: P2)

**Independent Test**: Log in as master (MSW session `master: true`), type 90% and blur; assert no modal and submit succeeds without token; repeat with a common user whose group has the permission.

**Acceptance Scenarios**:

1. **Given** a session user who belongs to a group with Master = Sim, **When** they enter any discount (0-100%), **Then** no modal opens and the API accepts it without a token.
2. **Given** a common user in a group with `permite_desconto_ilimitado = true`, **When** they enter any discount, **Then** same as above.
3. **Given** a user in several groups, **When** the effective policy is computed, **Then** unlimited if any group is master or unlimited; otherwise the highest `limite_desconto` among the groups.
4. **Given** a user without groups, **When** computing the policy, **Then** the limit is 0%.

### Edge Cases

- Discount of exactly the limit does not trigger the modal; one cent above (effective %) does.
- 100% discount allowed only when authorized/unlimited; net total 0 is valid.
- R$ mode: effective % per row used for limit comparison.
- Token expiry (5 minutes) between modal confirmation and submit: API returns 403; UI reopens the modal.
- Master password attempts are rate-limited (5 failures / 15 min per master user returns 429).
- Quote public/lead flows (spec 041) and quote-to-reservation conversion (spec 039) keep working: conversion copies stored discounts to the reservation without requiring a new authorization.
- Group edit page uses the same fields as create.
- Deleting a master user or removing master from a group invalidates later authorizations.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Quote and reservation forms (including the calendar modal) MUST render the pets field only when hotel config `aceita_pets` is true; otherwise `quantidade_pets` is sent as 0.
- **FR-002**: The API MUST reject `quantidade_pets > 0` (422) when the hotel does not accept pets.
- **FR-003**: The children label MUST show "Crianças (grátis até N anos)" with N = `limite_idade_crianca_gratis`.
- **FR-004**: Forms MUST show a "Diárias" section with a table with columns Tarifário, Início (diária), Término (diária), Vl. bruto (R$), Desc. (%), Vl. líquido (R$), one row per night, with an empty state.
- **FR-005**: The per-row Desc. (%) MUST accept 0-100 with up to 2 decimals.
- **FR-006**: Below the table, a "Desconto geral" field with a double button "R$ | %" MUST exist; in "%" mode it applies the same % to every row, replacing per-row values; per-row edits MUST update the general field with the mean of the rows.
- **FR-007**: In "R$" mode the amount MUST be distributed proportionally to gross per row in cents, the remainder going to the last row; amount greater than gross total is invalid.
- **FR-008**: The "Cupom de desconto" field MUST sit beside the general discount after the grid, without changing the suite list or per-night gross value.
- **FR-009**: The API MUST recompute gross from tariffs, apply the discounts server-side and persist per-night `desconto_percentual`, `valor_bruto`, `valor_liquido`, and totals (`valor_bruto_total`, `desconto_tipo`, `desconto_valor`, `valor_desconto_total`, `valor_total` net) on Orcamento and Reserva, plus `cupom_desconto` on Reserva (new column).
- **FR-010**: Groups MUST have `limite_desconto` (decimal 0-100, default 0) and `permite_desconto_ilimitado` (boolean, default false), editable in "Novo grupo" and "Editar grupo" (the limit as a field, the boolean in a "Permissões" section), returned by group list/get routes.
- **FR-011**: The session user payload MUST expose the effective policy: `master` (boolean), `desconto_ilimitado` (boolean), `limite_desconto` (number), computed server-side from the user's groups within the JWT hotel.
- **FR-012**: When the effective discount of a row or general exceeds the limit (and the user is not master/unlimited), blur from all discount inputs MUST open the limit-exceeded modal with master select, password input, confirm and cancel.
- **FR-013**: An endpoint MUST list the hotel's master users (id, nome only) and another MUST verify a chosen master user's password and return a short-lived (5 min) token bound to hotel, requesting user and master user; wrong password 401; unknown/non-master/other-hotel user 404; rate limit 429.
- **FR-014**: Reservation and quote create/update MUST enforce the limit server-side: discount above effective limit requires a valid token else 403 `DESCONTO_EXCEDE_LIMITE`.
- **FR-015**: Master or unlimited-permission users MUST NOT be limited, in UI and API.
- **FR-016**: Canceling the modal MUST clamp offending discounts to the limit.
- **FR-017**: Passwords MUST never be persisted, logged or returned; the audit log of the reservation/quote MUST record the authorizing master user id when a token was used.
- **FR-018**: All new routes/queries MUST scope by `hotel_id` from the JWT; foreign ids return 404.
- **FR-019**: Contracts in `packages/.contracts` MUST be updated first (Grupo, AuthUser, DiariaReserva, NoiteCalculadaOrcamento, Reserva/Orcamento, payloads, authorization types).
- **FR-020**: Deleting a group still returns 409 when users depend on it (unchanged behavior, covered by regression test).

### Key Entities

- **Grupo**: gains `limite_desconto` and `permite_desconto_ilimitado`.
- **Política de desconto (derived)**: per user, from groups: master / unlimited / limit.
- **Diária (noite) of Reserva/Orcamento**: gains gross, discount %, net.
- **Autorização de desconto**: short-lived token (hotel, requester, master user, expiry); not persisted beyond audit.
- **Reserva / Orcamento**: gain discount type/value, totals and (Reserva) coupon.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user applies a uniform discount to a multi-night stay with a single entry and sees updated totals instantly (under 1 s).
- **SC-002**: 100% of submissions above a user's limit without valid authorization are refused, both via the screen and direct requests.
- **SC-003**: The sum of per-night net values always equals the stored net total to the cent.
- **SC-004**: Zero cross-hotel data or authorization leakage in isolation tests.
- **SC-005**: Hotels not accepting pets show no pets field in 100% of the forms.

## Assumptions

- **A-1**: Pets/children/grid/discount apply to quote and reservation only; group page gets limit and permissions only (the request lists the group page for the group fields).
- **A-2**: One grid row per night; Início = night date, Término = next day.
- **A-3**: Limit default 0 means common users need authorization for any discount until an admin raises it (conservative; existing groups migrate to 0).
- **A-4**: Master user = user in at least one group with `master = 'S'` (spec 038).
- **A-5**: Multiple groups: unlimited if any is master/unlimited; else the highest limit.
- **A-6**: Server-side enforcement is in scope.
- **A-7**: Authorization token is a signed JWT-like value, TTL 5 minutes, single use per submit not required.
- **A-8**: Limit comparison uses effective percentage per row and for the general discount.
- **A-9**: R$ discount distributed proportionally with the remainder on the last row; general field in % mode shows the mean of rows (mean of rows, not weighted).
- **A-10**: Coupon stays a free-text label with no price effect; validation of coupons is out of scope.
- **A-11**: The Permissões section is a new section on the group form; only one permission for now.
- **A-12**: Money is handled in cents on the server, as in `TarifarioPricingService`.
