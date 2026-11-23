# Data Model: Filtro de Reservas por Período

No persisted entity changes. Contract `ReservaListParams`
(`packages/.contracts/src/reservas.ts`) already includes `check_in_de?: string`
and `check_in_ate?: string`.

## PeriodoCheckIn (front-end view model, `packages/web/src/lib/periodo_check_in.ts`)

| Field | Type | Meaning |
|---|---|---|
| `check_in_de` | `string` | Inclusive lower bound `YYYY-MM-DD` (always set) |
| `check_in_ate` | `string` | Inclusive upper bound `YYYY-MM-DD` (always set) |

Invariant: `0 <= dias(check_in_ate - check_in_de) <= LIMITE_DIAS_PERIODO` (30).

Local type only (not shared across packages), so it stays in web (`lib/`), not
in `.contracts`. Also exported: `PARAM_CHECK_IN_DE = 'check_in_de'`,
`PARAM_CHECK_IN_ATE = 'check_in_ate'`, type `CampoPeriodo`,
`LIMITE_DIAS_PERIODO = 30`.

### Raw URL input

`{ de?: string | null, ate?: string | null }` from `searchParams.get(...)`:
`null`/absent and `''` are both treated as "not provided"; otherwise candidate date.

### Validation rules

- Valid date: matches `^\d{4}-\d{2}-\d{2}$` AND is a real calendar date (e.g. `2026-02-30` invalid).
- Valid period: both bounds valid AND `0 <= ate - de <= 30` days (calendar days, UTC arithmetic).

### States / transitions

```text
resolve(raw, hoje):
  both not provided                     -> month(hoje) = {first_day, last_day}  (always valid: max diff 30)
  any provided value malformed          -> month(hoje)
  both provided, de > ate or span > 30  -> month(hoje)
  both provided, valid                  -> {de, ate}
  only de provided                      -> {de, de + 30}
  only ate provided                     -> {ate - 30, ate}

on change(campo, valor):
  valor ''                              -> no-op (period and URL unchanged, pagina unchanged)
  valor valid, inverts                  -> set bound AND other bound := valor
  valor valid, span > 30                -> set bound AND other := valor -/+ 30 (ate changed: de = ate - 30; de changed: ate = de + 30)
  valor valid, otherwise                -> set bound
  any applied change                    -> both keys written, pagina := 1, other URL params preserved
```

### Functions (pure, `hoje` injected)

- `periodo_mes_atual(hoje: Date): PeriodoCheckIn`
- `is_data_iso_valida(valor: string): boolean`
- `resolver_periodo_check_in(raw: { de?: string | null; ate?: string | null }, hoje: Date): PeriodoCheckIn`
- `ajustar_periodo(atual: PeriodoCheckIn, campo: CampoPeriodo, valor: string): PeriodoCheckIn`
