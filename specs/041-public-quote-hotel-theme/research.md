# Research: Hotel Theme on the Public Quote Page

All Technical Context unknowns are resolved below. Each decision references the spec FR it serves.

## R1. Where the theme reaches the public page

- **Decision**: Extend the existing public payload `GET /orcamentos/publico/:token` with `tema: HotelTemaPublico | null`. The Postgres repository's `find_by_token_publico` adds `tema` (selecting only `logo_principal` + 7 `cor_*`) to the existing `hotel` include; `map_row` maps it to `Orcamento.hotel.tema`.
- **Rationale**: One request, same unauthenticated endpoint, hotel resolved by the quote's `hotel_id` (FR-002). No new route, no new auth surface.
- **Alternatives considered**: a separate `GET /hoteis/publico/:id/tema` endpoint (rejected: would expose a hotel identifier publicly and allow enumeration of any hotel's branding; extra request); reading the theme via the `IHotelConfiguracaoRepository` inside the use case (rejected: the public use case only knows the token, and the orcamento aggregate already loads `hotel` in the same query).

## R2. Shape of the public theme contract

- **Decision**: New contract `HotelTemaPublico` in `packages/.contracts/src/hotel_configuracao.ts`, defined as `Pick<HotelTemaDTO, 'logo_principal' | 'cor_primaria' | 'cor_secundaria' | 'cor_fundo' | 'cor_superficie' | 'cor_texto_principal' | 'cor_texto_secundario' | 'cor_destaque'>`. `OrcamentoPublicoVisualizacao` gains required `tema: HotelTemaPublico | null`.
- **Rationale**: Derived from the existing DTO so it cannot drift (Principle I); excludes `id`, `hotel_id`, timestamps, `logo_escuro`, `favicon` (FR-003). Placing it in `hotel_configuracao.ts` (not `orcamentos.ts`) makes it reusable by other public pages (the parallel FNRH theme feature `specs/040-fnrh-public-theme` needs the same projection). Required + nullable makes the "no theme" case explicit (Principle IV).
- **Alternatives considered**: optional `tema?:` (rejected: implicit absence); flattening `hotel_logo`, `hotel_cor_primaria`... into the view (rejected: 8 loose fields, harder to pass around).

## R3. Stripping non-public fields

- **Decision**: The use case builds the projection explicitly via a pure function `projetar_tema_publico(tema)` (returns `null` for missing theme). The Zod response schema `hotel_tema_publico_schema` (strict object of the 8 fields, `.nullable()`) also strips unknown keys on serialization.
- **Rationale**: Defense in depth for FR-003; the route test asserts the keys of `body.tema` exactly.

## R4. Applying colors on the page (CSS-variable mechanism)

- **Decision**: A pure helper `packages/web/src/lib/tema_publico.ts` exports `resolver_estilo_tema_publico(tema: HotelTemaPublico | null): CSSProperties` which returns CSS custom properties applied as `style` on the page root wrapper:
  - Semantic token overrides (so `@hotelmind/ui` primitives such as `Button`, `Badge`, `Card`, `Separator` and classes like `bg-primary/10` adapt automatically, because the Tailwind preset resolves colors through `var(--token)` with `color-mix`): `--primary`, `--ring`, `--primary-text` ← `cor_primaria`; `--primary-foreground` ← contrast color (R5); `--background` ← `cor_fundo`; `--card` ← `cor_superficie`; `--foreground`, `--card-foreground` ← `cor_texto_principal`; `--muted-foreground` ← `cor_texto_secundario`; `--border` ← `cor_secundaria`.
  - Page-specific variables for the classes the page hardcodes today (`bg-slate-50`, `bg-white`, `bg-slate-100/60`, `text-slate-700/800/900`): `--orcamento-fundo`, `--orcamento-superficie`, `--orcamento-texto`, `--orcamento-destaque`. The page replaces those classes with arbitrary-value classes that carry the current value as fallback, e.g. `bg-[var(--orcamento-fundo,theme(colors.slate.50))]`, `bg-[var(--orcamento-superficie,theme(colors.white))]`, `text-[var(--orcamento-texto,theme(colors.slate.800))]`, `text-[var(--orcamento-destaque,var(--primary))]`.
  - `tema === null` → returns `{}`, so every fallback resolves to today's value (FR-007, SC-003).
  - Each color is validated with the HEX regex (`#RGB`/`#RRGGBB`); an invalid one is omitted so only that variable falls back (FR-006).
- **Rationale**: Scoped to the page subtree (FR-010): no `document.documentElement` mutation, no interference with `ThemeProvider` or the authenticated app. Inline variables on a descendant override `.dark` root values, so a stored dark preference cannot override the hotel palette (US1 scenario 8). Pure function = trivially unit-testable.
- **Alternatives considered**: writing variables onto `document.documentElement` in an effect (rejected: leaks into the rest of the SPA after navigation, needs cleanup, races with `ThemeProvider`); inline `style={{ color }}` on each element like `PreviewTemaCard` (rejected: dozens of call sites, primitives would not adapt); a new runtime theming primitive in `packages/ui` (rejected: only one consumer today; can be promoted later if FNRH reuses it).
- **Known limitation**: Radix `Dialog` portals render outside the wrapper, so `ModalReservarInfo` keeps the system default (documented as out of scope in the spec).

## R5. Readable text on the primary color

- **Decision**: `cor_texto_sobre(hex)` in the same helper computes WCAG relative luminance and returns `#ffffff` or `#0f172a`, whichever has the higher contrast ratio. The page's primary button drops the hardcoded `text-white` so it uses `text-primary-foreground` from the `Button` primitive.
- **Rationale**: FR-005 / SC-005 without adding a color library. Choosing the better of the two candidates guarantees the best available contrast; for a few mid-tone primaries neither candidate may reach 4.5:1, which is accepted (the hotel chose the color). Tests pin the two spec examples (`#1e3a8a` → `#ffffff`, `#fde047` → `#0f172a`) plus 3-digit HEX input.
- **Alternatives considered**: storing a foreground color in the theme (rejected: schema change, not requested); always white (rejected: unreadable on light primaries).

## R6. Logo and failure fallback

- **Decision**: New presentational component `packages/web/src/components/orcamentos/marca_hotel_orcamento.tsx` (`MarcaHotelOrcamento`, props `logoSrc: string | null`, `nomeHotel: string`, `variante: 'cabecalho' | 'rodape'`). It trims `logoSrc`; uses the existing hook `useCarregamentoImagem` (`packages/web/src/hooks/use_carregamento_imagem.ts`); renders `<img alt={nomeHotel}>` (object-contain, fixed slot height) unless the source is blank or the state is `falhou`, in which case it renders the current `Hotel` icon box (`bg-primary/10 text-primary`). Used in the header and footer.
- **Rationale**: Same pattern as the FNRH print (`lib/fnrh_impressao.ts` `resolver_marca_hotel`), reuses the tested image-state hook (FR-008, FR-009). Component lives in `components/orcamentos/` (front-end rule: no components in `pages/`).
- **Alternatives considered**: `<img onError>` local state (rejected: duplicates the hook); reusing `resolver_marca_hotel` (rejected: its fallback is the hotel name text, while this page's fallback is the icon).

## R7. Light/dark interaction

- **Decision**: No `ThemeProvider` changes. Without a theme the page behaves exactly as today. With a theme, the scoped variables win over the root `.dark` values.
- **Rationale**: FR-010, minimal blast radius.

## R8. Coexistence with uncommitted spec 039 work and parallel spec 040

- **Decision**: All edits to `orcamentos.ts` (contracts), `orcamento.ts` (entity), `postgres_orcamento_repository.ts`, `orcamentos_schema.ts`, `orcamentos_handlers.ts`, the public page and its spec are additive on top of the current working tree. Implementers must read the current file before editing and must not revert 039 changes. `HotelTemaPublico` is intended to be shared with `specs/040-fnrh-public-theme` (which currently names the same projection `FnrhTemaPublico`); whichever feature lands first creates it and the other reuses it.
