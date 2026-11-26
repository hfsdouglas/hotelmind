# Data Model: 042

## Grupo (add)
- `limite_desconto` Decimal(5,2), default 0, 0..100
- `permite_desconto_ilimitado` Boolean, default false

## Reserva / Orcamento (add)
- `valor_bruto_total` Decimal(10,2), `desconto_tipo` ('percentual'|'valor'|null), `desconto_valor` Decimal, `valor_desconto_total` Decimal(10,2), `valor_total` = net
- diárias (existing JSON/rows) gain `valor_bruto`, `desconto_percentual` (0..100, 2 dec), `valor_liquido`
- Reserva: `cupom_desconto` VarChar(50) null
- `desconto_autorizado_por_id` String? (master user id; audit)
- Migration defaults: existing rows desconto 0, bruto = valor_total, liquido = valor_diaria.

## AuthUser (contract, add)
`master: boolean`, `desconto_ilimitado: boolean`, `limite_desconto: number`

## Rules
- Sum(liquido) = valor_total (cents). liquido = bruto - round(bruto * pct).
- R$ discount: pct per night = share of gross; remainder cents on last night; effective % compared with limit.
- Effective policy: unlimited if any group master 'S' or permite_desconto_ilimitado; else max(limite_desconto); no groups = 0.
- All reads/writes filtered by `hotel_id` from JWT.
