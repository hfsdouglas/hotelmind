# Feature Specification: Campo "Master" no cadastro de grupos

**Feature Branch**: `038-group-master-field`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "Adicionar campo no formulário de grupos: Master. esse campo deve ser um input do tipo radio com opções "Sim" e "Não"."

**Scope**: Hotel (packages `web` + `api` + `.contracts`). Platform admin (`admin`) is not involved.

## Clarifications

### Session 2026-11-24

- Q: How is the value stored/transmitted? → A: As the code `'S'` (Sim) or `'N'` (Não), same convention already used by the group `status` field (Assumption A-1).
- Q: What is the default? → A: `'N'` (Não) for new groups and for every pre-existing group (Assumption A-2).
- Q: Does "Master" change permissions or any other behavior? → A: No. In this feature it is a stored, editable attribute only (Assumption A-3).

## User Scenarios & Testing *(mandatory)*

**Actors**: Authenticated hotel user with access to the "Grupos" screens (route permission already governed by spec 006-permissoes-grupos). No new permission is introduced.

### User Story 1 - Definir "Master" ao criar um grupo (Priority: P1)

Ao cadastrar um novo grupo, o usuário do hotel vê o campo "Master" com duas opções de rádio, "Sim" e "Não", com "Não" pré-selecionado, escolhe uma delas e salva. O grupo é criado com o valor escolhido.

**Why this priority**: It is the core of the request; without it the field cannot be set at all.

**Independent Test**: Open "Novo grupo", fill "Nome", pick "Sim" in "Master", save; reopen the created group and confirm "Sim" is selected (and the API returns `master: 'S'`).

**Acceptance Scenarios**:

1. **Given** the user opens the "Novo grupo" form, **When** the form renders, **Then** a field labelled "Master" shows two radio options "Sim" and "Não", exactly one selected, and "Não" is selected by default.
2. **Given** the "Novo grupo" form with a valid name, **When** the user selects "Sim" and saves, **Then** the group is created with Master = Sim, the success message "Grupo criado com sucesso." is shown and the user returns to the groups list.
3. **Given** the "Novo grupo" form with a valid name, **When** the user saves without touching "Master", **Then** the group is created with Master = Não.
4. **Given** a create request sent without the master value, **When** the system processes it, **Then** the group is stored with Master = Não.
5. **Given** a create request with a master value other than Sim/Não, **When** the system processes it, **Then** it is rejected with a validation error (400) and nothing is stored.

---

### User Story 2 - Alterar "Master" ao editar um grupo (Priority: P1)

Ao editar um grupo existente, o campo "Master" aparece pré-selecionado com o valor salvo; o usuário pode trocar entre "Sim" e "Não" e salvar.

**Why this priority**: Existing groups must be adjustable; otherwise the field is only writable once.

**Independent Test**: With a group stored as Master = Não, open its edit form, confirm "Não" is selected, switch to "Sim", save, reopen and confirm "Sim".

**Acceptance Scenarios**:

1. **Given** a group stored with Master = Sim, **When** the user opens its edit form, **Then** the "Sim" option is selected once the data loads.
2. **Given** a group that existed before this feature, **When** the user opens its edit form, **Then** "Não" is selected.
3. **Given** the edit form of a group with Master = Não, **When** the user selects "Sim" and saves, **Then** the group is updated to Master = Sim and the other fields (Nome, Descrição, Status, rotas) remain as submitted.
4. **Given** an update request that omits the master value, **When** the system processes it, **Then** the stored master value is unchanged.
5. **Given** an update request with an invalid master value, **When** the system processes it, **Then** it is rejected with 400 and the group is unchanged.
6. **Given** an update for a group id that does not exist in the user's hotel, **When** the request is processed, **Then** 404 is returned (existing behavior).

---

### User Story 3 - Isolamento entre hotéis (Priority: P1)

The master value of a group is visible and editable only within the hotel that owns the group.

**Why this priority**: Strict multi-tenancy is a non-negotiable principle.

**Independent Test**: With groups in hotel A and hotel B, authenticate as hotel A and confirm that reading or updating hotel B's group (including its master value) returns 404 and leaves it untouched, and that hotel A's list returns only hotel A groups with their own master values.

**Acceptance Scenarios**:

1. **Given** group G belongs to hotel B, **When** a hotel A user requests G by id or sends an update setting Master = Sim, **Then** the system responds 404 and G's master value is unchanged.
2. **Given** a create request whose body includes a `hotel_id` of another hotel, **When** it is processed, **Then** the group is created in the hotel of the authenticated user (body `hotel_id` is ignored) with the requested master value.
3. **Given** hotels A and B each have groups, **When** a hotel A user lists groups, **Then** only hotel A groups are returned, each with its master value.

---

### Edge Cases

- Pre-existing groups: after the change is deployed, all existing groups report Master = Não.
- Group detail loads slowly on the edit page: the radio must reflect the stored value once data arrives (not stay on the default).
- Duplicate group name on create/update still returns 409 with the current message; the master value does not affect name uniqueness.
- Deleting a group: unchanged by this feature (including its current responses, e.g. 409 when dependents block deletion and 404 when not found).
- Multiple groups in the same hotel may have Master = Sim at the same time (no uniqueness rule).
- Keyboard users can move between "Sim" and "Não" with arrow keys and the radio group is announced with the label "Master".
- Unauthenticated requests continue to return 401.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every group MUST have a "Master" attribute with exactly two possible values: Sim (`'S'`) or Não (`'N'`).
- **FR-002**: The "Novo grupo" and "Editar grupo" forms MUST display a field labelled "Master" rendered as a radio group with options "Sim" and "Não", placed in the "Dados do grupo" section after "Status".
- **FR-003**: On the "Novo grupo" form, "Não" MUST be selected by default.
- **FR-004**: On the "Editar grupo" form, the option matching the stored value MUST be selected after the group loads.
- **FR-005**: Creating a group without a master value MUST store Não; creating with Sim or Não MUST store that value.
- **FR-006**: Updating a group MUST change master only when a value is sent; omitting it MUST keep the stored value.
- **FR-007**: Any master value other than Sim/Não MUST be rejected with 400 (validation error) on create and update.
- **FR-008**: The group detail, list and create/update responses MUST include the master value.
- **FR-009**: All groups existing before this feature MUST be assigned Não.
- **FR-010**: Reading and changing master MUST be limited to groups of the hotel identified by the authenticated session (JWT); cross-hotel access MUST return 404 without revealing or changing data.
- **FR-011**: The master value MUST NOT alter permissions, route access, name uniqueness, deletion rules or any other existing behavior.
- **FR-012**: The radio group MUST be accessible: grouped with a visible "Master" label associated to the group, each option with its own clickable label.

### Key Entities

- **Grupo** (existing, hotel-scoped): user permission group of a hotel. Gains attribute **master** (Sim/Não, default Não). Other attributes unchanged: nome (grupo), descrição, status, rotas, hotel.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can set Master when creating a group and see the same value when reopening it, in 100% of attempts.
- **SC-002**: A user can change Master on an existing group in under 30 seconds (open, toggle, save).
- **SC-003**: 100% of groups existing before the release show Master = Não afterwards.
- **SC-004**: 0 cases where a user of one hotel can read or change the Master value of another hotel's group.
- **SC-005**: Existing group behaviors (create, edit, list, delete, route sync) keep passing their current acceptance tests unchanged.

## Assumptions

- **A-1 Value type**: `master` uses the `'S' | 'N'` code (Char(1)) like `status`, keeping the Grupo model consistent rather than introducing a boolean.
- **A-2 Default**: Não (`'N'`) for new groups and backfill for existing ones.
- **A-3 No behavior**: "Master" is informational in this feature; any rule tied to it (e.g. full access, protected from deletion, single master per hotel) is out of scope and would be a separate feature.
- **A-4 List screen**: the groups list page (`grupos/index`) does not gain a column or filter for Master; the API list response includes the field for future use.
- **A-5 Field name**: the attribute is named `master` in contracts, API and database.
- **A-6 Seeds**: development seed groups get an explicit master value (administrative group `'S'` if one exists, others `'N'`); this has no functional effect.
- **A-7 Placement**: the field appears below "Status" inside "Dados do grupo", using the native radio pattern already used in the application (no new UI primitive).
