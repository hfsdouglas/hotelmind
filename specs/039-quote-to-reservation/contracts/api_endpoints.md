# API contract: Converter orçamento em reserva

All endpoints require `app.authenticate`; `hotel_id` comes from `request.user.hotelId` only. Body/query never carries `hotel_id` (strict Zod objects; unknown keys are stripped).

## POST `/orcamentos/:id/converter` (new)

**Params**: `id` uuid.
**Body** (`converter_orcamento_body_schema`): `{ quarto_id: string (uuid) }`.

| Status | When | Body |
|---|---|---|
| 201 | Converted | `Reserva` (same serializer as `POST /reservas`, incl. `orcamento_id`) |
| 400 | Body invalid (missing/invalid `quarto_id`) | `{ message }` |
| 400 | Check-in before today | `{ message: "Não é possível converter um orçamento com check-in no passado." }` |
| 400 | Room not found in hotel | `{ message: "Suíte (quarto) não encontrada." }` |
| 400 | Room inactive | `{ message: "A suíte selecionada está inativa." }` |
| 400 | Room not in quoted category | `{ message: "A suíte selecionada não pertence à categoria do orçamento." }` |
| 400 | Capacity exceeded | `{ message: "A quantidade de pessoas excede a capacidade máxima da suíte (N pessoas)." }` |
| 400 | Meal plan missing/inactive, partner missing/inactive | same messages as `CriarReservaUseCase` |
| 401 | Not authenticated | `{ message }` |
| 404 | Quote not found in user's hotel | `{ message: "Orçamento não encontrado." }` |
| 409 | Quote status not `pendente`/`aprovado`, or concurrent conversion | `{ message: "Somente orçamentos pendentes ou aprovados podem ser convertidos em reserva." }` |
| 409 | Room occupied in period | `{ message: "A suíte selecionada já possui reserva no período informado.", alternativas: QuartoDisponivel[] (≤5) }` |

Response schema for 409: `z.object({ message: z.string(), alternativas: z.array(quarto_disponivel_schema).optional() })` (`orcamento_conversao_conflito_response_schema`).

## PUT `/orcamentos/:id` (changed)

- Body `status` enum: `pendente | cancelado | expirado` (`aprovado` or `convertido` → 400). `aprovado` is reachable only as the web conversion trigger; legacy `aprovado` quotes stay convertible via `POST /orcamentos/:id/converter`.
- 409 `{ message: "Orçamentos convertidos em reserva não podem ser alterados." }` when the quote is `convertido`.

## DELETE `/orcamentos/:id` (changed)

- 409 `{ message: "Este orçamento foi convertido na reserva {codigo} e não pode ser excluído." }` when the quote is `convertido`.

## GET `/orcamentos`, GET `/orcamentos/:id`, POST `/orcamentos` (changed)

- Response adds `reserva: { id, codigo } | null`.
- `GET /orcamentos` query `status` accepts `convertido`.
- `POST /orcamentos` body has no `status` field (unchanged).

## GET `/orcamentos/publico/:token` (changed)

- `status` may be `convertido`.

## Reservation endpoints (changed)

- Every reservation payload (`GET /reservas`, `GET /reservas/:id`, `POST /reservas`, `PUT /reservas/:id`, `PATCH /reservas/:id/status`) adds `orcamento_id: string | null`.
