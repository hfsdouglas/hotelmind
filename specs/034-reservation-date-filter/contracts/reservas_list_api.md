# Contract: `GET /reservas` period params (existing, unchanged)

Source: `packages/api/src/schemas/reservas/reservas_schema.ts` (`list_reservas_query_schema`),
type `ReservaListParams` in `packages/.contracts/src/reservas.ts`.

| Param | Format | Behavior |
|---|---|---|
| `check_in_de` | `YYYY-MM-DD` | `check_in >= check_in_de` (inclusive) |
| `check_in_ate` | `YYYY-MM-DD` | `check_in <= check_in_ate` (inclusive) |

Plus existing pagination (`pagina`, `limite`, `busca`) and filters (`status`,
`parceiro_comercial_id`, ...). Response `{ data, meta: { pagina, limite, total, ultima_pagina } }`.

| Case | Status |
|---|---|
| Valid params | 200, only reservations of the JWT `hotel_id` |
| Malformed date (e.g. `2026/12/01`) | 400 (schema validation) |
| `check_in_de > check_in_ate` | 200, empty `data`, `total: 0` |
| No token | 401 |

Both params remain optional and the API applies no span limit (unchanged).
The 30-day cap is enforced only by the web front-end: the `/reservas` page
always sends **both** `check_in_de` and `check_in_ate`, with
`check_in_ate - check_in_de <= 30` days (see [url_state.md](./url_state.md)).

Tenancy: `hotel_id` comes only from the JWT; the querystring has no hotel param.
Tests to add are listed in tasks.md (Phase 2).
