# Data Model: Hotel Theme on the Public Quote Page

No new tables, columns or migrations. The feature projects existing data.

## Source: `HotelTema` (existing, Prisma `hoteis_temas`, spec 028)

| Field | Type | Used here |
|---|---|---|
| `id`, `hotel_id`, `created_at`, `updated_at` | — | No (never exposed publicly) |
| `logo_principal` | `text?` (data URI or URL) | Yes |
| `logo_escuro`, `favicon` | `text?` | No |
| `cor_primaria`, `cor_secundaria`, `cor_fundo`, `cor_superficie`, `cor_texto_principal`, `cor_texto_secundario`, `cor_destaque` | `varchar(7)` HEX, DB defaults | Yes |

Relationship: `Hotel 1 — 0..1 HotelTema` (`Hotel.tema`, unique `hotel_id`). `Orcamento N — 1 Hotel` via `orcamento.hotel_id`.

## Contract: `HotelTemaPublico` (new, `packages/.contracts/src/hotel_configuracao.ts`)

```ts
export type HotelTemaPublico = Pick<
  HotelTemaDTO,
  | 'logo_principal'
  | 'cor_primaria'
  | 'cor_secundaria'
  | 'cor_fundo'
  | 'cor_superficie'
  | 'cor_texto_principal'
  | 'cor_texto_secundario'
  | 'cor_destaque'
>
```

## Contract change: `OrcamentoPublicoVisualizacao` (`packages/.contracts/src/orcamentos.ts`)

Adds `tema: HotelTemaPublico | null` (required, nullable).

- `null` ⇔ the quote's hotel has no `HotelTema` row.
- Object ⇔ row exists; values copied as stored (no default substitution in the API).

## API domain: `Orcamento.hotel` (`packages/api/src/core/entities/orcamento.ts`)

`OrcamentoProps['hotel']` gains `tema?: HotelTemaPublico | null`. Populated only by `find_by_token_publico` (other reads leave it `undefined`).

## Validation / derivation rules

| Rule | Where | FR |
|---|---|---|
| Theme belongs to `orcamento.hotel_id` (relation include, no input hotel id) | Postgres repository | FR-002 |
| Only the 8 public fields leave the API | `projetar_tema_publico` in use case + response schema | FR-003 |
| Color applied only if `/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/` | web `lib/tema_publico.ts` | FR-006 |
| Logo shown only if trimmed non-empty and image did not fail | `MarcaHotelOrcamento` | FR-008, FR-009 |
| Foreground on primary = higher-contrast of `#ffffff` / `#0f172a` | web `lib/tema_publico.ts` | FR-005 |

## Color → page usage map

| Theme color | CSS variables set on page wrapper | Visual targets |
|---|---|---|
| `cor_primaria` | `--primary`, `--ring`, `--primary-text` | Primary button, total value, section icons, links, `bg-primary/10` chips, focus ring |
| (derived) | `--primary-foreground` | Primary button label |
| `cor_fundo` | `--background`, `--orcamento-fundo` | Page background |
| `cor_superficie` | `--card`, `--orcamento-superficie` | Cards, card headers, header, footer, bottom bar, date boxes |
| `cor_texto_principal` | `--foreground`, `--card-foreground`, `--orcamento-texto` | Headings, values |
| `cor_texto_secundario` | `--muted-foreground` | Labels, helper text |
| `cor_destaque` | `--orcamento-destaque` | "Proposta Especial" eyebrow, coupon tag |
| `cor_secundaria` | `--border` | Card/header/footer borders, separators |

Fallback when a variable is absent: the current class value (`slate-50`, `white`, `slate-800`, system tokens).

## State

Read-only feature; no lifecycle transitions. Page states: `carregando` (system default) → `erro/nao encontrado` (system default) | `pronto` (theme applied if `tema` non-null).
