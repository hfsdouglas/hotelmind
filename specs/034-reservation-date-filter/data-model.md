# Data Model: Filtro de Reservas por Período

No persisted entity changes. Contract `ReservaListParams`
(`packages/.contracts/src/reservas.ts`) already includes `check_in_de?: string`
and `check_in_ate?: string`.

## PeriodoCheckIn (front-end view model, `packages/web/src/lib/periodo_check_in.ts`)

| Field | Type | Meaning |
|---|---|---|
| `check_in_de` | `string \| undefined` | Inclusive lower bound `YYYY-MM-DD`; `undefined` = open |
| `check_in_ate` | `string \| undefined` | Inclusive upper bound `YYYY-MM-DD`; `undefined` = open |

Local type only (not shared across packages), so it stays in web (`lib/`), not
in `.contracts`.

### Raw URL input

`{ de: string | null, ate: string | null }` from `searchParams.get(...)`:
`null` = absent, `''` = cleared, otherwise candidate date.

### Validation rules

- Valid date: matches `^\d{4}-\d{2}-\d{2}$` AND is a real calendar date (e.g. `2026-02-30` invalid).
- Valid period: each non-empty bound valid AND, when both set, `de <= ate`.

### States / transitions

```text
DEFAULT  (both params absent, or any invalid)  -> resolves to {first_day, last_day} of hoje's month
EXPLICIT (both set)                            -> {de, ate}
OPEN_START (de='' , ate set)                   -> {undefined, ate}
OPEN_END   (de set, ate='')                    -> {de, undefined}
ALL        (de='' , ate='')                    -> {undefined, undefined}

on change(campo, valor):
  valor ''                -> that bound becomes open (other unchanged)
  valor valid, no invert  -> set bound
  valor valid, inverts    -> set bound AND other bound := valor
  any change              -> pagina := 1, other URL params preserved
```

### Functions (pure, `hoje` injected)

- `periodo_mes_atual(hoje: Date): { check_in_de: string; check_in_ate: string }`
- `is_data_iso_valida(valor: string): boolean`
- `resolver_periodo_check_in(raw, hoje): PeriodoCheckIn`
- `ajustar_periodo(atual: PeriodoCheckIn, campo: 'check_in_de' | 'check_in_ate', valor: string): PeriodoCheckIn`
