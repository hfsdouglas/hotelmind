# Research: Filtro de Reservas por Período

## R1. Which reservation date is filtered

- **Decision**: Check-in date, inclusive bounds (`check_in >= de AND check_in <= ate`).
- **Rationale**: Already implemented by `GET /reservas` (`list_reservas_query_schema`, Postgres and in-memory repositories) and present in `ReservaListParams`; matches the first date in the "Período" column. Zero API/contract change.
- **Alternatives**: Stay overlap `[check_in, check_out)` (consistent with availability/calendar, but needs new contract fields, schema, repository queries and use-case tests; out of scope for "filtro do mês"); check-out date (less common for operations).

## R2. URL state design

- **Decision**: Params `check_in_de` / `check_in_ate` (same names as the API). Both absent or both empty → current month. One valid bound with the other absent/empty → the other derived at 30 days (see R9). Written together on every change, always non-empty.
- **Rationale**: Front-end rule: list filters live in URL params. Reusing API names avoids mapping.
- **Superseded**: the original "present but empty → open bound" rule was removed by the 30-day cap (R9).
- **Alternatives**: A sentinel like `periodo=todos` (extra param, only covers "both open"); storing the default month in the URL on first load (pollutes history with a replace, breaks "back").

## R3. Writing the params

- **Decision**: Dedicated hook `use_filtro_periodo_check_in` using `useSearchParams` + `useTransition`, not `usePaginacao.setParams`.
- **Rationale**: Both bounds must be written atomically (inversion and 30-day adjustment change the other bound), and a cleared field must be a no-op rather than a key deletion; `usePaginacao.setParam(s)` deletes keys on `''`. Changing `use_paginacao.ts` semantics affects every list page.
- **Alternatives**: Add an option to `usePaginacao` to keep empty values (broader blast radius).

## R4. Apply timing

- **Decision**: Apply on a complete valid date (DatePicker emits `onChange` only for full `dd/mm/aaaa` or empty).
- **Rationale**: Consistent with status/parceiro Selects; "Pesquisar" remains the search-text trigger.
- **Alternatives**: Apply only on "Pesquisar" (requires local draft state duplicating URL state, inconsistent with other filters).

## R5. Inverted range

- **Decision**: Auto-adjust the other bound to the changed value.
- **Rationale**: No error state needed; SC-005 holds by construction; typed input bypasses `minDate`, so auto-adjust is the only uniform guard.
- **Alternatives**: Inline error and skip query; `minDate` on end only.

## R6. Placement in the ui

- **Decision**: New optional `addon?: ReactNode` prop on ui `SearchBar` (generic slot), story `WithAddon`, spec cases.
- **Rationale**: The "Pesquisar" button is rendered inside `SearchBar`; the requested slot sits between the input and that button. A slot keeps domain wording in web.
- **Alternatives**: Build a web-local search bar (duplicates a pattern, forbidden); place dates in `filters` (wrong position).

## R7. Test determinism

- **Decision**: Pure helpers take `hoje: Date`; the hook calls `new Date()` at its boundary. Vitest fakes `Date`; Playwright uses `page.clock.setFixedTime`.
- **Rationale**: Existing patterns in `calendario_selecao.spec.tsx` and `tests/utils/calendario_reservas.ts`.

## R8. API coverage gap

- **Decision**: Add use-case and route tests for `check_in_de`/`check_in_ate` (inclusive bounds, open bounds, inverted → empty, malformed → 400, cross-hotel isolation).
- **Rationale**: Brief reports no coverage; the feature relies on it. The API keeps accepting open bounds and any span (the 30-day cap is UI-only).

## R9. 30-day cap (change request: "limite de período de 30 dias para pesquisa de reservas")

- **Decision**: `LIMITE_DIAS_PERIODO = 30`, measured as the calendar-day difference `check_in_ate - check_in_de <= 30` (exactly 30 valid). Front-end only. On user change, inversion rule first, then if span > 30 move the other bound to exactly 30 days. Clearing a field is a no-op (period kept, field re-displays the value on blur). URL: span > 30 → current month; single bound → other derived at ±30 days.
- **Rationale**: Day difference ≤ 30 keeps every default month valid (01/12–31/12 = 30), so the default never conflicts with the cap. Auto-adjusting (instead of an error) mirrors R5 and keeps the screen always in a valid state. Deriving the missing bound keeps old/shared single-bound links useful without allowing unbounded queries. UTC calendar arithmetic avoids DST off-by-one.
- **Alternatives**: Count inclusive days (≤ 30 days including both ends; would make 31-day default months invalid); show an error and skip the query; enforce in the API (out of scope: no contract/schema change requested); keep open bounds (contradicts the cap).
