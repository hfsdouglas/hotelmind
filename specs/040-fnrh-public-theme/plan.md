# Implementation Plan: Hotel Theme on the Public FNRH Page

**Branch**: `040-fnrh-public-theme` | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/040-fnrh-public-theme/spec.md`

## Summary

The public FNRH link response (`GET /reservas/publico/:token`) gains a `tema`
field: a minimal projection (main logo + 7 HEX colors) of the theme saved for
the hotel that owns the token's reservation, or `null`. The theme is read
through a new narrow repository port (`IHotelTemaRepository.find_by_hotel_id`)
keyed by `reserva.hotel_id`. In `web`, a pure resolver maps the theme onto the
design system CSS variables (with per-color fallback and computed contrast
foregrounds), a hook applies those variables to `document.documentElement`
while the page is mounted (so Radix portals inherit them and the inline values
beat the `.dark` class), and a header brand component shows the logo with
fallback to the current icon.

## Technical Context

**Language/Version**: TypeScript (strict), Node (api), React 18 + Vite (web)

**Primary Dependencies**: Fastify + fastify-type-provider-zod + Prisma (api);
React, TanStack Query, Tailwind preset from `@hotelmind/ui`, MSW, Playwright (web)

**Storage**: PostgreSQL, existing `hoteis_temas` table (`HotelTema`, unique per
`hotel_id`). No migration.

**Testing**: Vitest (api use case with in-memory fakes, route via Fastify
`inject`), Vitest + RTL + MSW (web lib/hook/component/page), Playwright (E2E)

**Target Platform**: Public mobile-first web page `/fnrh/:token`

**Project Type**: pnpm monorepo web service + SPA (`packages/.contracts`,
`packages/api`, `packages/web`)

**Performance Goals**: One extra indexed lookup by `hotel_id` per public
request; no extra HTTP request on the page.

**Constraints**: Public, unauthenticated endpoint: expose only whitelisted
theme fields; tenant resolved only from the token; existing 404 and 60/min rate
limit unchanged; no change for hotels without a theme.

**Scale/Scope**: 1 contract change, 1 new repo port (+2 impls), 1 use case, 1
route schema, 1 web lib, 1 hook, 1 component, 1 page, mocks, 1 E2E file.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Applies | Compliance |
|---|---|---|
| I. Contract-first | Yes | `FnrhTemaPublico` + `FnrhPublicaView.tema` added in `packages/.contracts/src/reservas.ts` before api/web; Zod `fnrh_tema_publico_schema` derived from it in api `schemas/`. |
| II. Layer boundaries | Yes | Route only wires and serializes; use case orchestrates; Prisma access only in `postgres_hotel_tema_repository.ts`; web: CSS-variable math in `lib/`, DOM side effect in `hooks/`, UI in `components/reservas/`, page only composes. |
| III. SOLID (ISP/DIP) | Yes | New narrow `IHotelTemaRepository` (one read method) instead of widening `IHotelRepository.findById` (which would load large logo data for admin/auth callers). Injected into the use case as an interface. |
| IV. Explicit over implicit | Yes | `tema: null` is explicit; fallbacks documented with rationale comments; no `as` casts outside boundaries; default token values are named constants. |
| V. Low coupling | Yes | Web consumes only the contract; no cross-package runtime imports. |
| VI. Clean code / snake_case | Yes | All new files snake_case; magic HEX literals extracted as constants. |
| VII. Testability | Yes | In-memory `InMemoryHotelTemaRepository`; route tested via `inject`; lib functions pure; hook tested against jsdom `documentElement`. |
| Multi-tenancy | Yes | Theme read by `reserva.hotel_id` from the token only; cross-hotel isolation tests at use case, route and E2E level. No JWT on this public route by design (existing). |
| TDD | Yes | tasks.md orders failing specs before each production task. |

Result: PASS (pre-design and post-design). No violations; Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/040-fnrh-public-theme/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── fnrh_publica_tema.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/.contracts/src/
└── reservas.ts                                   # + FnrhTemaPublico, FnrhPublicaView.tema

packages/api/src/
├── core/repositories/hotels/
│   ├── hotel_tema_repository.ts                  # NEW IHotelTemaRepository
│   ├── implementation/postgres_hotel_tema_repository.ts   # NEW
│   └── in-memory/in_memory_hotel_tema_repository.ts       # NEW
├── core/usecases/reservas/
│   ├── buscar_fnrh_publica_use_case.ts           # + temas_repo, tema projection
│   └── fnrh_use_cases.spec.ts                    # + theme scenarios
├── schemas/reservas/reservas_schema.ts           # + fnrh_tema_publico_schema
└── routes/reservas/
    ├── reservas_publicas_routes.ts               # wire PostgresHotelTemaRepository
    └── reservas_publicas_routes.spec.ts          # + theme + isolation + whitelist

packages/web/src/
├── lib/tema_publico.ts (+ .spec.ts)              # NEW pure resolver
├── hooks/use_tema_publico.ts (+ .spec.tsx)       # NEW applies/removes CSS vars
├── components/reservas/
│   └── marca_hotel_fnrh_publica.tsx (+ .spec.tsx) # NEW header brand (logo/icon)
├── pages/public/fnrh/index.tsx                   # use hook + brand component
├── pages/public/fnrh/fnrh_publica_page.spec.tsx  # + theme scenarios
├── mocks/fnrh/fnrh_handlers.ts                   # + tema: null default, themed tokens
└── tests/fnrh/fnrh_publica_tema.e2e.ts           # NEW E2E (US1-US3)
```

**Structure Decision**: Existing monorepo layout; the brand component goes to
`components/reservas/` next to `ficha_fnrh_impressao.tsx` (FNRH components
already live there). No `components/` folder in `pages/`.

## Design Notes

- **Use case**: `BuscarFnrhPublicaUseCase(reservas_repo, hotels_repo?, temas_repo?, status_service = new ReservaStatusService())`.
  After the existing token/status/check-out guards, it calls
  `temas_repo.find_by_hotel_id(reserva.hotel_id)` and projects the entity to
  `FnrhTemaPublico` (trim `logo_principal`, empty → `null`). No repo or no
  theme → `tema: null`. Existing callers passing two arguments keep working.
- **Route**: response schema `fnrh_publica_view_schema` gains
  `tema: fnrh_tema_publico_schema.nullable()`; the Zod object (non-passthrough)
  strips any extra field, a second guard for FR-002.
- **Web resolver** (`lib/tema_publico.ts`):
  `resolver_variaveis_tema_publico(tema: FnrhTemaPublico | null): Record<string, string>`
  returns `{}` for `null`; otherwise per FR-006 mapping, each value validated by
  `cor_hex_valida` and replaced by `TEMA_PADRAO_SISTEMA[token]` (constants equal
  to the light values in `packages/ui/src/styles/tokens.css`) when invalid;
  foregrounds via `cor_contraste(hex)` (WCAG relative luminance, returns
  `#ffffff` or `#0f172a`). Variables: `--primary`, `--primary-foreground`,
  `--ring`, `--primary-text`, `--secondary`, `--secondary-foreground`,
  `--background`, `--card`, `--popover`, `--muted`, `--foreground`,
  `--card-foreground`, `--popover-foreground`, `--muted-foreground`,
  `--accent`, `--accent-foreground`. Status/destructive/border tokens untouched (FR-014).
- **Hook** (`hooks/use_tema_publico.ts`): `useTemaPublico(tema)` sets each
  variable with `document.documentElement.style.setProperty` in an effect and
  removes exactly those properties in the cleanup (FR-011). Inline style on
  `<html>` wins over `:root` and `.dark` rules (FR-010) and is inherited by
  Radix portals rendered in `<body>`. It never touches the `dark` class or the
  `roomio-theme` localStorage key.
- **Brand component** (`components/reservas/marca_hotel_fnrh_publica.tsx`):
  props `{ hotel_nome: string; logo_src: string | null }`; uses
  `useCarregamentoImagem(logo_src)`; renders `<img alt={hotel_nome}>`
  (`max-h-10 max-w-40 object-contain`, `data-testid="fnrh-logo-hotel"`) when
  state is `carregada`; otherwise the current icon box (`data-testid="fnrh-icone-hotel"`)
  so no broken image is ever shown (FR-012/013). The page keeps the `<h1>` with
  the hotel name.
- **Page**: calls `useTemaPublico(fnrhView?.tema ?? null)` at top level (before
  early returns), so loading/error states get `{}` → system default (FR-009).

## Complexity Tracking

No violations.
