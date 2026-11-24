# Data Model: Converter orçamento em reserva

All models are tenant data scoped by `hotel_id` (taken from the JWT only).

## Prisma changes (`packages/api/src/prisma/schema.prisma`)

### Reserva (add)

| Field | Type | Notes |
|---|---|---|
| `orcamento_id` | `String?` `@unique` | FK → `Orcamento.id`, `onDelete: Restrict`. `NULL` for reservations not created from a quote. |

Relation: `orcamento Orcamento? @relation(fields: [orcamento_id], references: [id], onDelete: Restrict)`.
Index: the `@unique` already indexes the FK (satisfies the "index every FK" rule).

### Orcamento (add)

| Field | Type | Notes |
|---|---|---|
| `reserva` | `Reserva?` | Back-relation only (no column). |
| `status` | unchanged column `VarChar(20)` | New allowed value `convertido`. |

### Migration

`packages/api/src/prisma/migrations/20261124130000_add_orcamento_id_to_reservas/migration.sql`:
`ALTER TABLE "reservas" ADD COLUMN "orcamento_id" TEXT;` + unique index + FK `ON DELETE RESTRICT ON UPDATE CASCADE`. No data backfill.

## Domain entities

### Orcamento (`core/entities/orcamento.ts`)

- `OrcamentoProps.reserva?: { id: string; codigo: string } | null`
- `status` accepts `convertido`.
- Helper getters: `pode_ser_convertido` (`pendente` | `aprovado`), `esta_convertido` (`convertido`).

### Reserva (`core/entities/reserva.ts`)

- `ReservaProps.orcamento_id?: string | null` (default `null`).

## State machine (Orcamento.status)

```text
pendente ──convert──► convertido (terminal)
aprovado (legacy) ──convert──► convertido (terminal)
pendente ⇄ cancelado ⇄ expirado   (manual edit)
aprovado (legacy) ──manual edit──► pendente | cancelado | expirado
convertido ──edit/delete/convert──► rejected 409
* ──manual set "convertido" or "aprovado"──► rejected 400
```

Web trigger: on the edit screen, choosing "Aprovado" and saving keeps the current status in the PUT and opens the conversion modal; confirming runs `pendente ──convert──► convertido`.

## Repository changes

### `IOrcamentoRepository` (`core/repositories/orcamentos/orcamento_repository.ts`)

- `find_by_id` / `list` return `reserva` summary (`{ id, codigo } | null`).
- New `marcar_como_convertido(id: string, hotel_id: string): Promise<Orcamento>` — sets `status = 'convertido'`, scoped by `hotel_id`.
- `UpdateOrcamentoData.status` typed as `OrcamentoStatusEditavel`.

### `IReservaRepository` (`core/repositories/reservas/reserva_repository.ts`)

- `CreateReservaData.orcamento_id?: string | null`.
- `create` throws `OrcamentoNaoConversivelError` when the unique `orcamento_id` is violated (Prisma `P2002`; in-memory fake checks existing rows).

## Mapping quote → reservation

| Reserva | Source |
|---|---|
| `hotel_id` | JWT |
| `titular_nome` / `titular_telefone` / `titular_email` | `orcamento.lead.nome` / `.telefone` / `.email` (empty string → `null`) |
| `quarto_id` | request body |
| `regime_alimentacao_id`, `parceiro_id`, `check_in`, `check_out`, `quantidade_adultos`, `quantidade_criancas` | quote |
| `valor_total` | quote `valor_total` normalized to 2 decimals |
| `detalhamento_diarias` | quote `detalhamento_noites` (same shape) |
| `observacoes` | quote `observacoes` + `Pets: n` + `Cupom: X` lines |
| `status` | `a_confirmar` |
| `codigo` | `gerar_proximo_codigo(hotel_id)` |
| `token_fnrh` | random 24 bytes base64url |
| `orcamento_id` | quote id |

Guest slots: positions 1..(adultos + criancas), slot 1 pre-filled with holder name/phone/email.
