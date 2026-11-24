# Data Model: Hotel Theme on the Public FNRH Page

No schema change or migration. Reads existing `HotelTema` (`hoteis_temas`, unique `hotel_id`, cascade on hotel delete).

## FnrhTemaPublico (new contract, read-only projection)

| Field | Type | Source | Rule |
|---|---|---|---|
| `logo_principal` | `string \| null` | `HotelTema.logo_principal` | trimmed; empty/whitespace → `null` |
| `cor_primaria` | `string` | `HotelTema.cor_primaria` | HEX `#RGB`/`#RRGGBB` (entity-validated) |
| `cor_secundaria` | `string` | idem | HEX |
| `cor_fundo` | `string` | idem | HEX |
| `cor_superficie` | `string` | idem | HEX |
| `cor_texto_principal` | `string` | idem | HEX |
| `cor_texto_secundario` | `string` | idem | HEX |
| `cor_destaque` | `string` | idem | HEX |

Excluded on purpose: `id`, `hotel_id`, `created_at`, `updated_at`, `logo_escuro`, `favicon`.

## FnrhPublicaView (existing contract, changed)

- `+ tema: FnrhTemaPublico | null` – theme of `reserva.hotel_id`; `null` when the hotel has no theme or the theme port is not wired.

## Ownership / tenancy

`Reserva(token_fnrh) → hotel_id → HotelTema(hotel_id)`. No request input selects the hotel.

## State

No lifecycle/state transitions; read-only. Theme updates (spec 028) are reflected on the next page load.

## Web token mapping (derived, not persisted)

| Theme field | CSS variables |
|---|---|
| `cor_primaria` | `--primary`, `--ring`, `--primary-text`, `--primary-foreground` (contrast) |
| `cor_secundaria` | `--secondary`, `--secondary-foreground` (contrast) |
| `cor_fundo` | `--background` |
| `cor_superficie` | `--card`, `--popover`, `--muted` |
| `cor_texto_principal` | `--foreground`, `--card-foreground`, `--popover-foreground` |
| `cor_texto_secundario` | `--muted-foreground` |
| `cor_destaque` | `--accent`, `--accent-foreground` (contrast) |
