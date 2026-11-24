# Research: Converter orçamento em reserva

No `NEEDS CLARIFICATION` remained in the Technical Context. Decisions below fix the design gaps listed in the context brief.

## R-1 Link between Orcamento and Reserva

- **Decision**: Add `orcamento_id String? @unique` on `Reserva` (FK to `Orcamento`, `onDelete: Restrict`), back-relation `reserva Reserva?` on `Orcamento`.
- **Rationale**: The reservation is born from the quote; a unique nullable FK enforces "at most one reservation per quote" at the database level (FR-009) and gives the 409-on-delete dependency (FR-012). Existing reservations stay `NULL`.
- **Alternatives**: `reserva_id` on `Orcamento` (no DB guarantee against two reservations created concurrently before the quote update); pivot table (overkill for 1:1).

## R-2 Status `convertido`

- **Decision**: Extend `OrcamentoStatus` with `'convertido'` (terminal). Introduce `OrcamentoStatusEditavel = Exclude<OrcamentoStatus, 'convertido'>` used by `UpdateOrcamentoPayload.status` and by the create/update Zod schemas, so the status can only be set by the conversion use case (FR-013). The list query schema accepts all five values.
- **Update (change request 2026-11-24)**: the API `update_orcamento_body_schema.status` is narrowed further to `pendente | cancelado | expirado` (`aprovado` → 400), because `aprovado` became the conversion trigger in the web edit screen. The contract type `OrcamentoStatusEditavel` was left unchanged (no contract change); the narrowing lives in the API Zod schema only.
- **Rationale**: Explicit lifecycle; the column is a plain `VarChar(20)`, so no DB enum migration.

## R-3 Conversion use case and pricing

- **Decision**: New `ConverterOrcamentoEmReservaUseCase` in `core/usecases/orcamentos/`. It does not call `CriarReservaUseCase` because that use case reprices from rate plans; conversion must honour the quoted price (A-5). It reuses the same validation messages and `ConsultarDisponibilidadeUseCase` for the 409 alternatives. `valor_total` is normalized to 2 decimals with the existing `normalize_valor_diaria` helper from `core/entities/tarifario.ts`; `detalhamento_noites` maps 1:1 onto `DiariaReserva` (same shape).
- **Order of operations**: load quote (hotel scoped) → eligibility (409) → past check-in (400) → room checks incl. category (400) → meal plan / partner (400) → room conflict (409 + alternativas) → create reservation with `orcamento_id` → guest slots → status history → mark quote `convertido`.
- **Rationale**: The quote changes only after the reservation exists (FR-010). The unique FK makes a concurrent second create fail; the Prisma repository maps `P2002` on `orcamento_id` to `OrcamentoNaoConversivelError` (409). This mirrors `CriarReservaUseCase`, which is also not wrapped in a cross-aggregate transaction; a unit of work was rejected as disproportionate for this feature (documented in plan Complexity Tracking as "none": no violation).

## R-4 "Today" for the past check-in rule

- **Decision**: Inject a clock function `obter_data_hoje: () => string` (YYYY-MM-DD) into the use case constructor, default `() => new Date().toISOString().slice(0, 10)` supplied by the route composition root.
- **Rationale**: Constitution IV (explicit dependencies) and VII (testable without real time). Same date convention as `salvar_ficha_publica_use_case.ts`.

## R-5 Pets and coupon

- **Decision**: Append `Pets: {n}` / `Cupom: {codigo}` lines to the reservation `observacoes` (A-6). Pure helper `montar_observacoes_conversao` in `core/services/observacoes_conversao_service.ts` (no I/O, no spec per back-end rules; covered by use case spec).

## R-6 Edit / delete of converted quotes

- **Decision**: `EditarOrcamentoUseCase` and `ExcluirOrcamentoUseCase` throw `OrcamentoConvertidoError` (409) when `existing.status === 'convertido'`. Delete message names the reservation code (from `existing.reserva?.codigo`).

## R-7 Route naming

- **Decision**: `POST /orcamentos/:id/converter`, body `{ quarto_id }`, 201 with the reservation payload (same serializer shape as `POST /reservas`). Single-word segment sidesteps the snake_case vs. kebab-case mismatch between CLAUDE.md and existing routes.
- **Serializer reuse**: `reserva_to_response` is currently a private function in `routes/reservas/reservas_routes.ts`; move it to `routes/reservas/reserva_response.ts` (exported) so both route plugins share it, and add `orcamento_id`.

## R-8 Web room list

- **Decision**: Reuse `GET /reservas/disponibilidade` (params: quote dates, regime, `pessoas = adultos + criancas`, `parceiro_id`) and filter client-side by `categoria_id === orcamento.categoria_quarto_id` in hook `use_quartos_disponiveis_orcamento.ts`. The displayed price is the quoted total, not the availability price.
- **Rationale**: No new endpoint; the API still enforces the category rule (FR-003).

## R-9 Web edit screen guard

- **Decision**: `pages/app/reservas/orcamentos/[id]/editar.tsx` redirects to `/reservas/orcamentos` with toast "Orçamentos convertidos não podem ser editados." when the loaded quote is `convertido`; the select offers Pendente, Aprovado, Cancelado, Expirado (no Convertido).

## R-11 Conversion trigger (change request 2026-11-24)

- **Decision**: Conversion is started from the edit screen, not from the list. Selecting "Aprovado" and saving PUTs the other fields with the loaded status (never `aprovado`; a legacy `aprovado` quote with unchanged status omits `status`), then opens `ModalConverterOrcamento` (reused as is), which calls the existing `POST /orcamentos/:id/converter`. Closing the modal refetches the quote; once `convertido`, the R-9 guard redirects to the list. Cancelling converts nothing. The list's "Converter em reserva" action and modal were removed. Selecting "Aprovado" on a `cancelado` or `expirado` quote is blocked on the client with the inline status error "Somente orçamentos pendentes podem ser aprovados." (no PUT, no modal, no converter call), instead of saving the other fields and then hitting the converter's 409. The status Select ignores empty `onValueChange` values (Radix may emit `''` before options register), which otherwise made unchanged saves on `aprovado`/`cancelado`/`expirado` quotes fail validation silently.
- **Rationale**: Stakeholder request: conversion is bound to the change to "Aprovado" and the status cannot change afterwards (the `convertido` lock). Persisting `aprovado` before the reservation exists would leave an approved but unconverted quote if the user cancelled, so the status is never saved as `aprovado` by an edit.
- **Alternatives**: Saving `aprovado` and converting server-side in the PUT (would change the endpoint contract and need a room in the PUT body); keeping the list action alongside (rejected by the request).

## R-10 Public page

- **Decision**: `pages/public/orcamento/index.tsx` hides the "Reservar Agora" footer and shows "Convertido em reserva" when `status === 'convertido'`.
