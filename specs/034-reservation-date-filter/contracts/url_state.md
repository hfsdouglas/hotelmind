# Contract: `/reservas` period URL state

| Param | Format | Absent | Empty (`key=`) | Invalid |
|---|---|---|---|---|
| `check_in_de` | `YYYY-MM-DD` | see resolution | same as absent | see resolution |
| `check_in_ate` | `YYYY-MM-DD` | see resolution | same as absent | see resolution |

Open bounds are **not** valid state: the resolved period always has both bounds
and a span of at most `LIMITE_DIAS_PERIODO = 30` days, measured as the
calendar-day difference `check_in_ate - check_in_de` (exactly 30 is valid).

## Resolution (read) — `resolver_periodo_check_in({ de?, ate? }, hoje)`

Always returns both bounds as ISO strings. Empty and absent are equivalent.

1. Both absent/empty → current month: `check_in_de = YYYY-MM-01`, `check_in_ate = last day` (browser local date). Always valid (31-day month = 30-day difference).
2. Any provided value malformed / not a real date → rule 1.
3. Both provided with `de > ate` or `ate - de > 30` days → rule 1.
4. Both provided and valid → used as is.
5. Only `de` provided → `check_in_ate = de + 30 days`.
6. Only `ate` provided → `check_in_de = ate - 30 days`.

The URL is never rewritten on read.

## Write (on user change) — `setPeriodo(campo, valor)`

- `valor === ''` (field cleared) → no-op: nothing is written, `pagina` unchanged; the field re-displays the current value when it loses focus.
- Otherwise compute `ajustar_periodo(atual, campo, valor)`:
  1. Set the field.
  2. Inversion first: if `de > ate`, the other bound moves to the same day.
  3. Cap: else if `ate - de > 30`, the other bound moves so the span is exactly 30 (changed `check_in_ate` → `de = ate - 30`; changed `check_in_de` → `ate = de + 30`).
- Always write **both** keys as non-empty ISO dates (an open bound never reaches the URL through the UI).
- Set `pagina=1`; preserve `busca`, `status`, `parceiro_id`, `limite`, `ordenar_por`, `direcao`.
- Single navigation entry per change (push), inside a transition.

## Query mapping

`reservasService.list({ ..., check_in_de, check_in_ate })` always with both
bounds set. `queryKey` includes both values.

## Examples (today = 2026-11-23)

| URL | Fields | API params |
|---|---|---|
| `/reservas` | 01/11/2026, 30/11/2026 | `check_in_de=2026-11-01&check_in_ate=2026-11-30` |
| `?check_in_de=&check_in_ate=` | 01/11/2026, 30/11/2026 | month default |
| `?check_in_de=2026-12-01&check_in_ate=2026-12-31` | 01/12/2026, 31/12/2026 | same (exactly 30 days) |
| `?check_in_de=2026-12-01` | 01/12/2026, 31/12/2026 | `check_in_de=2026-12-01&check_in_ate=2026-12-31` |
| `?check_in_de=2026-11-01&check_in_ate=` | 01/11/2026, 01/12/2026 | `check_in_de=2026-11-01&check_in_ate=2026-12-01` |
| `?check_in_ate=2026-12-31` | 01/12/2026, 31/12/2026 | `check_in_de=2026-12-01&check_in_ate=2026-12-31` |
| `?check_in_de=2026-12-15&check_in_ate=` | 15/12/2026, 14/01/2027 | `check_in_de=2026-12-15&check_in_ate=2027-01-14` |
| `?check_in_de=2026-12-01&check_in_ate=2027-01-01` | 01/11/2026, 30/11/2026 | month default (31 days) |
| `?check_in_de=2026-13-45` | 01/11/2026, 30/11/2026 | month default |
| `?check_in_de=2026-12-31&check_in_ate=2026-12-01` | 01/11/2026, 30/11/2026 | month default |

## Change examples (from `?check_in_de=2026-12-01&check_in_ate=2026-12-10`)

| Change | Result written |
|---|---|
| `check_in_ate = 2026-12-31` | `2026-12-01` .. `2026-12-31` (no adjust) |
| `check_in_ate = 2027-01-15` | `2026-12-16` .. `2027-01-15` |
| `check_in_de = 2026-10-01` | `2026-10-01` .. `2026-10-31` |
| `check_in_de = 2026-12-15` | `2026-12-15` .. `2026-12-15` (inversion) |
| `check_in_de = 2027-06-01` | `2027-06-01` .. `2027-06-01` (inversion precedes cap) |
| `check_in_ate = ''` | nothing written |
