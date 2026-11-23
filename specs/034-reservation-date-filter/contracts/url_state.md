# Contract: `/reservas` period URL state

| Param | Format | Absent | Empty (`key=`) | Invalid |
|---|---|---|---|---|
| `check_in_de` | `YYYY-MM-DD` | see resolution | open lower bound | see resolution |
| `check_in_ate` | `YYYY-MM-DD` | see resolution | open upper bound | see resolution |

## Resolution (read)

1. Both absent → current month: `check_in_de = YYYY-MM-01`, `check_in_ate = last day` (browser local date).
2. Any non-empty value malformed / not a real date, or both set with `de > ate` → treat as rule 1 (URL not rewritten).
3. Otherwise → empty means open bound, non-empty value used as is (one present + one absent ⇒ the absent one is open).

## Write (on user change)

- Always write **both** keys; an open bound is written as an empty value.
- Set `pagina=1`; preserve `busca`, `status`, `parceiro_id`, `limite`, `ordenar_por`, `direcao`.
- Single navigation entry per change (push), inside a transition.
- Inverted result is impossible: the other bound is moved to the changed value.

## Query mapping

`reservasService.list({ ..., check_in_de, check_in_ate })` with open bounds
omitted (`undefined`). `queryKey` includes both values.

## Examples (today = 2026-11-23)

| URL | Fields | API params |
|---|---|---|
| `/reservas` | 01/11/2026, 30/11/2026 | `check_in_de=2026-11-01&check_in_ate=2026-11-30` |
| `?check_in_de=2026-12-01&check_in_ate=2026-12-31` | 01/12/2026, 31/12/2026 | same |
| `?check_in_de=2026-11-01&check_in_ate=` | 01/11/2026, empty | `check_in_de=2026-11-01` |
| `?check_in_de=&check_in_ate=` | empty, empty | none |
| `?check_in_de=2026-12-01` | 01/12/2026, empty | `check_in_de=2026-12-01` |
| `?check_in_de=2026-13-45` | 01/11/2026, 30/11/2026 | month default |
| `?check_in_de=2026-12-31&check_in_ate=2026-12-01` | 01/11/2026, 30/11/2026 | month default |
