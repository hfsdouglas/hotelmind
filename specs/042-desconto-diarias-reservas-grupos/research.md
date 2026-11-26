# Research: 042

- **Discount persistence**: Decision: store per-night `valor_bruto`, `desconto_percentual`, `valor_liquido` (extend the existing diárias JSON/rows) and totals on Reserva/Orcamento; Reserva gains `cupom_desconto`. Rationale: audit and quote-to-reservation copy (spec 039). Alternative: only total discount (loses per-night detail).
- **Server enforcement**: Decision: pure `DescontoService` (cents math, R$ to % proportional distribution, remainder to last night) reused by create/edit quote and reservation. Alternative: UI-only (bypassable).
- **Master authorization**: Decision: `POST /auth/autorizacoes-desconto` verifies master password (existing hashing util) within JWT hotel, returns signed token (5 min, claims hotel_id, solicitante_id, master_id); create/edit use cases validate it. Rate limit per master. Alternative: send password with each reservation request (leaks secret into business payloads).
- **Policy in session**: Decision: `ResolvePoliticaDescontoUseCase` computes `{master, desconto_ilimitado, limite_desconto}` from user groups; returned in login and `/auth/me`-like session payload and used by the API for enforcement. Alternative: web computes from groups (insecure).
- **Group fields**: `limite_desconto Decimal(5,2) default 0`, `permite_desconto_ilimitado Boolean default false`.
- **Grid rows**: one row per night from `calcular_reserva` nights; rows sent as `descontos_diarias: {data, desconto_percentual}[]`.
- **Pets**: web hides by `useHotelConfiguracao().aceita_pets`; API validates.
- **Modal trigger**: blur of the discount fieldset (focus leaving container via `onBlur` with `relatedTarget` outside).
