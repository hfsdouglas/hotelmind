# UI Contract: Public quote page theming (`/orcamento/:token`)

## `resolver_estilo_tema_publico(tema)` — `packages/web/src/lib/tema_publico.ts`

```ts
export function resolver_estilo_tema_publico(
  tema: HotelTemaPublico | null
): CSSProperties
export function cor_texto_sobre(cor_hex: string): '#ffffff' | '#0f172a'
export function cor_hex_valida(valor: string): boolean
```

- `null` → `{}`.
- Valid colors → CSS variables per the map in `data-model.md`.
- Invalid color → its variables omitted (others kept); `--primary-foreground` omitted when `cor_primaria` is invalid.

## `MarcaHotelOrcamento` — `packages/web/src/components/orcamentos/marca_hotel_orcamento.tsx`

| Prop | Type | Notes |
|---|---|---|
| `logoSrc` | `string \| null` | `tema?.logo_principal ?? null` |
| `nomeHotel` | `string` | Used as `alt` |
| `variante` | `'cabecalho' \| 'rodape'` | Slot size (header 36px box, footer 40px box, same as today) |

Observable behaviour:

- Non-blank `logoSrc` and image not failed → `getByRole('img', { name: nomeHotel })`; no default icon (`data-testid="marca-hotel-icone-padrao"`).
- Blank/null `logoSrc` or failed load → default `Hotel` icon box with `data-testid="marca-hotel-icone-padrao"`; no `img` role.

## Page (`packages/web/src/pages/public/orcamento/index.tsx`)

- Root wrapper of the ready state: `data-testid="orcamento-publico"` with `style={resolver_estilo_tema_publico(orcamento.tema)}`.
- Header and footer render `MarcaHotelOrcamento` instead of the inline `Hotel` icon.
- Hardcoded `bg-slate-50`, `bg-white`, `bg-slate-100/60`, `text-slate-700/800/900` replaced by variable-backed classes with the current value as fallback; primary button drops `text-white`.
- Loading and not-found states unchanged (no theme style).

## MSW fixtures (`packages/web/src/mocks/orcamentos/orcamentos_handlers.ts`)

- Existing `orcamento_publico` and `orcamento_publico_convertido` gain `tema: null` (default appearance).
- New exported `TOKEN_ORCAMENTO_TEMATIZADO = 'orcamento-tematizado'` and `TEMA_HOTEL_FIXTURE: HotelTemaPublico` (primary `#7c3aed`, background `#fff7ed`, accent `#f59e0b`, logo = small inline SVG data URI) served for that token.
