# Feature Specification: Converter orçamento em reserva

**Feature Branch**: `039-quote-to-reservation`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "Permitir transformar orçamentos em reservas."

**Scope**: Hotel (packages `web` + `api` + `.contracts`). Platform admin (`admin`) is not involved. All data is scoped by the hotel of the authenticated user (from the session token only).

## Clarifications

### Session 2026-11-24

No open questions were escalated. Every gap was resolved from the existing code, the related specs (023-reservation-quotes, 025-reservations-management, 027-partner-rate-plans) or a sensible default, recorded under **Assumptions** (A-1 to A-12).

### Change request 2026-11-24 (stakeholder refactor)

- Q: How is a quote turned into a reservation? → A: "Para transformar um orçamento em reserva, deve ser com base na troca para o status 'aprovado'. Após essa troca, não poderá trocar mais o status. Remover botão de transformar em reserva das ações na pesquisa." Conversion is triggered on the quote edit screen by changing the status to "Aprovado" and saving: the other fields are saved first (keeping the current status), then the conversion modal opens; confirming converts the quote (status `convertido`, locked from then on); cancelling converts nothing and the quote keeps its previous status. The "Converter em reserva" row action is removed from the quotes list. `aprovado` can no longer be set through the quote edit API (400); legacy quotes already `aprovado` remain convertible. Affected: lifecycle table, US1 (narrative, Independent Test, scenarios 1, 2, 4), US3 scenario 3, FR-013, FR-017, FR-021, SC-001.

## User Scenarios & Testing *(mandatory)*

**Actors**

- **Hotel user**: authenticated staff member with access to the "Orçamentos" screen (route permission already governed by the existing group/route permission model). No new permission is introduced (A-10).
- **Customer (lead)**: the person the quote was made for. Does not act in this feature; their data becomes the reservation holder.

**Quote lifecycle (after this feature)**

| From | Event | To |
|---|---|---|
| `pendente` | Converted into a reservation | `convertido` |
| `aprovado` (legacy) | Converted into a reservation | `convertido` |
| `cancelado`, `expirado`, `convertido` | Conversion attempt | unchanged (rejected, 409) |
| `convertido` | Manual edit / status change / delete | unchanged (rejected, 409) |
| any non-`convertido` | Manual status change to `convertido` or `aprovado` through the edit API | unchanged (rejected, 400) |
| `pendente` (web edit screen) | User selects "Aprovado" and saves, then confirms the conversion modal | `convertido` |
| `pendente` (web edit screen) | User selects "Aprovado", saves, then cancels the modal | unchanged (`pendente`) |
| `cancelado`, `expirado` (web edit screen) | User selects "Aprovado" and saves | unchanged (inline error on the status field; nothing saved, no modal) |

`convertido` is terminal: it can only be reached through the conversion action and never left (A-2). In the web app, choosing "Aprovado" on the edit screen is the trigger of the conversion; `aprovado` itself is never persisted by an edit.

### User Story 1 - Converter um orçamento em reserva (Priority: P1)

Na tela de edição de um orçamento pendente (ou aprovado legado), o usuário do hotel troca a situação para "Aprovado" e salva. Os demais campos são gravados (mantendo a situação atual) e um modal mostra o resumo do orçamento (cliente, período, hóspedes, regime, categoria, valor) e a lista de suítes disponíveis da categoria orçada para o período. O usuário escolhe uma suíte e confirma. O sistema cria a reserva com os dados do orçamento, mantém o valor orçado, marca o orçamento como "Convertido" e informa o código da reserva criada.

**Why this priority**: It is the whole request; without it a quote must be retyped manually as a reservation.

**Independent Test**: With a `pendente` quote (lead "Maria", 2 adults, 3 nights, category "Luxo", total R$ 1.500,00) and one free "Luxo" room, open its edit screen, change the status to "Aprovado", save, pick the room in the modal and confirm; a reservation with holder "Maria", the same dates, 2 adults, total R$ 1.500,00 and status "A confirmar" exists in the reservations list, and the quote shows the "Convertido" badge.

**Acceptance Scenarios**:

1. **Given** any quote, **When** the quotes list renders, **Then** no row shows a "Converter em reserva" action; **and given** the edit screen of a `pendente` quote, **When** the user changes the status to "Aprovado" and saves, **Then** the other fields are saved with the current status (`aprovado` is never sent; for a legacy `aprovado` quote whose status is unchanged the status is omitted) and, on success, the conversion modal opens; **and when** the user cancels the modal, **Then** nothing is converted and the quote keeps its previous status.
2. **Given** the user saved the edit screen with status "Aprovado", **When** the modal opens, **Then** it shows the lead name, phone and email, check-in, check-out, number of nights, adults, children, pets, meal plan, room category, partner (if any) and the quoted total, and lists only the active rooms of the quoted category that are free for the whole period and fit the quote's adults + children.
3. **Given** the modal with a selected room, **When** the user confirms, **Then** a reservation is created with: holder name/phone/email = lead name/phone/email; the chosen room; the quote's meal plan, partner, check-in, check-out, adults and children; total and nightly breakdown equal to the quote's; status `a_confirmar`; a new sequential reservation code; guest slots for adults + children with slot 1 pre-filled with the holder data; and a status history entry attributed to the user.
4. **Given** the conversion succeeded, **When** the response arrives, **Then** the modal closes, a success message "Reserva {codigo} criada a partir do orçamento." is shown, the edit screen refetches the quote and, since it is now `convertido`, redirects to the list with "Orçamentos convertidos não podem ser editados."; the quote row shows the "Convertido" badge without the edit and delete actions.
5. **Given** the quote has pets or a discount coupon, **When** it is converted, **Then** the reservation notes contain the quote notes followed by "Pets: {n}" (when n > 0) and "Cupom: {código}" (when present) (A-6).
6. **Given** the confirm button was clicked, **When** the request is in progress, **Then** the confirm button is disabled so the conversion cannot be submitted twice from the UI.
7. **Given** no free room of the quoted category exists for the period, **When** the modal opens, **Then** it shows "Nenhuma suíte disponível desta categoria para o período." and the confirm button stays disabled (A-4).

---

### User Story 2 - Regras de bloqueio e erros na conversão (Priority: P1)

O sistema impede conversões inválidas e informa o motivo, sem criar reserva nem alterar o orçamento.

**Why this priority**: A wrong conversion creates double bookings or duplicated reservations, which is a direct operational loss.

**Independent Test**: Call the conversion for a `cancelado` quote and for an already converted quote; both return 409 with a message, no reservation is created and the quote is unchanged. Repeat with a room that became occupied: 409 with alternative rooms.

**Acceptance Scenarios**:

1. **Given** a quote with status `cancelado`, `expirado` or `convertido`, **When** conversion is requested, **Then** it is rejected with 409 and the message "Somente orçamentos pendentes ou aprovados podem ser convertidos em reserva.", no reservation is created and the quote is unchanged.
2. **Given** a quote whose check-in date is before today, **When** conversion is requested, **Then** it is rejected with 400 "Não é possível converter um orçamento com check-in no passado." (A-7).
3. **Given** the chosen room got a reservation overlapping the period after the modal opened, **When** the user confirms, **Then** it is rejected with 409, the message "A suíte selecionada já possui reserva no período informado." and up to 5 alternative available rooms; the modal shows the message and reloads the room list; the quote stays unchanged.
4. **Given** a room that does not belong to the quoted category, **When** conversion is requested with it, **Then** it is rejected with 400 "A suíte selecionada não pertence à categoria do orçamento." (A-4).
5. **Given** a room that is inactive, does not exist in the hotel, or whose capacity is smaller than adults + children, **When** conversion is requested, **Then** it is rejected with 400 and the corresponding message (same messages as reservation creation).
6. **Given** the quote's meal plan or partner became inactive since the quote was made, **When** conversion is requested, **Then** it is rejected with 400 with the same messages used by reservation creation.
7. **Given** a request without a room, **When** conversion is requested, **Then** it is rejected with 400 (validation error).
8. **Given** two conversion requests for the same quote arrive at the same time, **When** both are processed, **Then** exactly one reservation is created and the other request receives 409 (A-8).
9. **Given** an unauthenticated request, **When** conversion is requested, **Then** 401 is returned.
10. **Given** any 4xx response, **When** the web modal receives it, **Then** it shows the server message in an error toast and keeps the modal open (except for 409 "not eligible", which closes the modal and makes the edit screen refetch the quote).

---

### User Story 3 - Orçamento convertido fica bloqueado e vinculado à reserva (Priority: P2)

Depois de convertido, o orçamento vira registro histórico: não pode ser editado nem excluído, e mostra a reserva gerada. A reserva expõe de qual orçamento veio.

**Why this priority**: Keeps quote and reservation consistent and auditable, but the conversion itself (US1) already delivers value.

**Independent Test**: Convert a quote, then try to edit and delete it via the API (both 409) and confirm the list shows "Convertido" with the reservation code; fetch the reservation and confirm it references the quote id.

**Acceptance Scenarios**:

1. **Given** a converted quote, **When** an edit is requested, **Then** it is rejected with 409 "Orçamentos convertidos em reserva não podem ser alterados." and nothing changes.
2. **Given** a converted quote, **When** a delete is requested, **Then** it is rejected with 409 "Este orçamento foi convertido na reserva {codigo} e não pode ser excluído." and nothing is deleted.
3. **Given** any quote, **When** an edit sets status `convertido` or `aprovado` through the API, **Then** it is rejected with 400 (validation) and nothing changes; the edit screen's status selector does not offer "Convertido" (its "Aprovado" option triggers the conversion flow of US1 instead of being saved).
4. **Given** a converted quote, **When** the quote is fetched or listed, **Then** it includes the generated reservation id and code, and the list shows the "Convertido" badge with "Reserva {codigo}" beneath it.
5. **Given** the quotes list request with status filter `convertido`, **When** it is processed, **Then** only converted quotes of the hotel are returned (the web list has no status filter today; adding one is out of scope).
6. **Given** a reservation created from a quote, **When** the reservation is fetched, **Then** it includes the origin quote id; reservations created directly have it empty.
7. **Given** the public quote link of a converted quote, **When** the customer opens it, **Then** the page still loads and shows the status "Convertido em reserva" instead of the "Reservar" call to action (A-11).
8. **Given** the reservation created from a quote is later cancelled, **When** the quote is viewed, **Then** it stays `convertido` and linked (A-3).

---

### User Story 4 - Isolamento entre hotéis (Priority: P1)

**Why this priority**: Cross-hotel leakage is a critical security bug (constitution / CLAUDE.md).

**Independent Test**: As a user of hotel B, request conversion of a quote of hotel A, and of a hotel B quote using a room of hotel A; both fail and nothing changes in either hotel.

**Acceptance Scenarios**:

1. **Given** a quote belonging to hotel A, **When** a user of hotel B requests its conversion, **Then** 404 "Orçamento não encontrado." is returned and no reservation is created in either hotel.
2. **Given** a hotel B quote and a room id belonging to hotel A, **When** a user of hotel B requests conversion with it, **Then** 400 "Suíte (quarto) não encontrada." is returned.
3. **Given** a successful conversion, **When** the reservation is created, **Then** its hotel is the authenticated user's hotel; any hotel identifier sent in the request body or query is ignored/rejected.

---

### Edge Cases

- Quote with 0 children and 0 pets: notes receive no extra lines; guest slots = adults.
- Quote notes empty but pets/coupon present: notes contain only the "Pets"/"Cupom" lines.
- Quote nightly breakdown stored with values as text: reservation total keeps the same amount with 2 decimal places (e.g. "1500.00").
- Lead without email or phone: reservation holder email/phone stay empty (allowed by reservation rules).
- Quote check-in today: allowed.
- Room list in the modal fails to load: the modal shows an error message and the confirm button stays disabled.
- Quote edited by another user between opening the modal and confirming (e.g. cancelled): conversion returns 409 not-eligible; the modal closes and the edit screen refetches the quote.
- Edit screen of a `cancelado` or `expirado` quote, status changed to "Aprovado" and saved: the status field shows the inline error "Somente orçamentos pendentes podem ser aprovados."; no update request is sent, the conversion modal does not open and no conversion is requested (FR-021).
- Edit screen saved with the status left unchanged (any loaded status): the save proceeds normally; for a legacy `aprovado` quote the update omits the status and shows the regular success message, without opening the conversion modal.
- Existing quotes keep their statuses; existing reservations have no origin quote.

## Requirements *(mandatory)*

### Functional Requirements

**Conversion**

- **FR-001**: The system MUST provide a "convert quote into reservation" action for an authenticated hotel user, taking the quote identifier and the chosen room as the only inputs.
- **FR-002**: Only quotes with status `pendente` or `aprovado` MUST be convertible; any other status MUST be rejected with 409 and no side effects.
- **FR-003**: The chosen room MUST exist in the user's hotel, be active, belong to the quote's room category, have capacity for adults + children and be free for the whole quote period; otherwise the request is rejected (400 for invalid room, 409 with up to 5 alternatives for an occupied room).
- **FR-004**: The quote's meal plan MUST be active and, when present, its partner MUST be active; otherwise 400.
- **FR-005**: Quotes whose check-in is before the current date MUST be rejected with 400.
- **FR-006**: The created reservation MUST copy from the quote: meal plan, partner, check-in, check-out, adults, children, total value and nightly breakdown (no repricing); holder name/phone/email from the quote's lead; notes per FR-007; and MUST receive status `a_confirmar`, a new sequential code, a new guest-registration (FNRH) token, guest slots for adults + children (slot 1 pre-filled with holder data) and a status history entry with the acting user.
- **FR-007**: Reservation notes MUST be the quote notes followed, each on its own line, by "Pets: {n}" when the quote has pets > 0 and "Cupom: {código}" when the quote has a coupon.
- **FR-008**: On success the quote status MUST become `convertido` and the quote MUST be linked to the created reservation; the response MUST return the created reservation (201) including its code and origin quote id.
- **FR-009**: A quote MUST be convertible at most once; concurrent requests MUST result in exactly one reservation, the others receiving 409.
- **FR-010**: If the reservation cannot be created, the quote MUST remain unchanged.

**Converted quote rules**

- **FR-011**: Editing a converted quote MUST be rejected with 409.
- **FR-012**: Deleting a converted quote MUST be rejected with 409 with a message naming the reservation code (quote has a dependent reservation).
- **FR-013**: The statuses `convertido` and `aprovado` MUST NOT be settable through quote create/edit (400 on attempt); the edit status values are `pendente`, `cancelado`, `expirado`.
- **FR-014**: Quote responses (detail and list) MUST include the linked reservation summary (id and code) or empty when not converted; the list status filter MUST accept `convertido`.
- **FR-015**: Reservation responses MUST include the origin quote id (empty for reservations not created from a quote).
- **FR-016**: The public quote view MUST accept the `convertido` status and show "Convertido em reserva" without the reservation call to action.

**Web UI**

- **FR-017**: The quotes list MUST NOT show a "Converter em reserva" row action, and MUST hide edit and delete actions for `convertido` quotes.
- **FR-018**: The status badge MUST support "Convertido" (label "Convertido") and show "Reserva {codigo}" beneath it.
- **FR-019**: The conversion modal MUST show the quote summary (US1 scenario 2), list the available rooms of the quoted category for the quote period and party size, require a room selection before enabling confirmation, disable confirmation while submitting, and show server error messages.
- **FR-020**: After success the web app MUST show a success toast with the reservation code and refresh quote and reservation data.
- **FR-021**: The quote edit screen status selector MUST NOT offer "Convertido"; selecting "Aprovado" and saving MUST first save the other fields with the current status (never sending `aprovado`) and, on success, open the conversion modal; cancelling the modal MUST convert nothing; closing the modal MUST refetch the quote. Selecting "Aprovado" on a `cancelado` or `expirado` quote and saving MUST show the inline status error "Somente orçamentos pendentes podem ser aprovados." and send no update, open no modal and request no conversion. Opening (or returning to) the edit screen of a converted quote MUST redirect to the list with the message "Orçamentos convertidos não podem ser editados."

**Tenancy**

- **FR-022**: Every read and write in this feature MUST be scoped by the hotel taken from the authenticated session; quotes or rooms of other hotels MUST behave as not found.

### Key Entities

- **Orçamento (quote)**: gains status `convertido` and a link to the reservation it generated (at most one).
- **Reserva (reservation)**: gains an optional, unique reference to its origin quote. All other attributes unchanged.
- **Lead**: source of the reservation holder's name, phone and email (read only).
- **Quarto (room)**: chosen at conversion time; must belong to the quote's category.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A hotel user converts a quote into a reservation in under 30 seconds from the quote edit screen (select "Aprovado", save, pick room, confirm).
- **SC-002**: 100% of converted reservations keep the quoted total, dates, party size, meal plan and partner exactly (verified by automated tests).
- **SC-003**: 0 duplicated reservations from the same quote, including under concurrent requests.
- **SC-004**: 0 cross-hotel reads or writes in the isolation scenarios.
- **SC-005**: Every rejected conversion leaves both quote and reservation data unchanged (verified by automated tests for each rejection rule).

## Assumptions

- **A-1**: Conversion is an explicit staff action in the web app; the customer cannot convert from the public page.
- **A-2**: A new terminal quote status `convertido` is introduced rather than reusing `aprovado`, so converted quotes are distinguishable and double conversion is impossible.
- **A-3**: Cancelling or changing the generated reservation later does not change the quote (no reverse sync).
- **A-4**: The room must belong to the quoted category because the price was quoted for that category; changing category requires editing the quote first. Room choice is limited to the hotel's free rooms of that category.
- **A-5**: The quoted price is honoured: total and nightly breakdown are copied, not recalculated, even if rate plans changed.
- **A-6**: Reservations have no pets or coupon fields, so these quote values are preserved as lines in the reservation notes (adding columns is out of scope).
- **A-7**: "Today" is the server's current date (YYYY-MM-DD); quotes with past check-in cannot be converted (edit dates first).
- **A-8**: Single conversion is guaranteed at the data level (one reservation per quote), not only by the UI.
- **A-9**: Holder data comes from the lead as is; staff can adjust the reservation afterwards in the existing reservation screens. The conversion modal does not edit holder data.
- **A-10**: Permission to convert follows access to the quotes screen (same as edit/delete); no new permission entry.
- **A-11**: The public page only needs to recognize the new status; no new public action.
- **A-12**: Error status conventions follow the existing reservations/quotes API: 400 validation/business-rule, 401 unauthenticated, 404 not found in the hotel, 409 state conflicts (not eligible, already converted, occupied room, delete/edit of converted quote), 422 only where already used for missing rate coverage (not applicable here since there is no repricing).

## Out of Scope

- Converting one quote into several reservations/rooms, or partial conversion.
- Reverting a conversion.
- Automatic expiration of quotes.
- Changing the reservation creation flow outside quotes, adding pets/coupon columns to reservations, or showing the origin quote inside reservation screens beyond the returned id.
- Admin (platform) features.
- A status filter control in the web quotes list (API filter only).
