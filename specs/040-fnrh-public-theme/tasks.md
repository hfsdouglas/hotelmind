---

description: "Tasks for 040-fnrh-public-theme"
---

# Tasks: Hotel Theme on the Public FNRH Page

**Input**: Design documents from `/specs/040-fnrh-public-theme/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/fnrh_publica_tema.md, quickstart.md

**Tests**: Mandatory (TDD, constitution + root `CLAUDE.md`). Every [TEST] task must be written and seen failing before the [PROD] task that satisfies it.

**Ownership**: **[TEST]** tasks go to `qa-tester`; **[PROD]** tasks go to `fullstack-specialist`.

## Format: `[ID] [P?] [Story] [TEST|PROD] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (hotel palette + logo applied), US2 (fallback to system default), US3 (minimal, tenant-scoped theme exposure)
- Run only the specs touched by the task (`pnpm --filter <pkg> exec vitest run <path>` / `pnpm --filter web exec playwright test <path>`), never the whole suite.
- Shared fixture values (use them verbatim across api/web tests): hotel A theme `cor_primaria '#7c3aed'`, `cor_secundaria '#64748b'`, `cor_fundo '#fdf4ff'`, `cor_superficie '#faf5ff'`, `cor_texto_principal '#1e1b4b'`, `cor_texto_secundario '#475569'`, `cor_destaque '#f59e0b'`, `logo_principal 'data:image/png;base64,iVBORw0KGgo='`; hotel B theme identical except `cor_primaria '#16a34a'`, `logo_principal null`.

---

## Phase 1: Setup (contracts first)

- [X] T001 [PROD] In `packages/.contracts/src/reservas.ts` add `export interface FnrhTemaPublico { logo_principal: string | null; cor_primaria: string; cor_secundaria: string; cor_fundo: string; cor_superficie: string; cor_texto_principal: string; cor_texto_secundario: string; cor_destaque: string }` (types only, per `contracts/fnrh_publica_tema.md`) and add `tema: FnrhTemaPublico | null` to `FnrhPublicaView`. Ensure it is exported from the contracts entry point. Run `pnpm --filter api exec tsc --noEmit` and `pnpm --filter web exec tsc --noEmit` and fix only type errors caused by this change by adding `tema: null` to existing fixtures (e.g. `fnrh_view` in `packages/web/src/mocks/fnrh/fnrh_handlers.ts`, fixtures in `packages/web/src/pages/public/fnrh/fnrh_publica_page.spec.tsx`). Production use case/schema changes are NOT part of this task.

---

## Phase 2: Foundational (data access port + fakes)

**Purpose**: Narrow theme read port used by the public use case (research R1). No DB migration: `hoteis_temas` already exists.

- [X] T002 [PROD] Create `packages/api/src/core/repositories/hotels/hotel_tema_repository.ts` exporting `export interface IHotelTemaRepository { find_by_hotel_id(hotel_id: string): Promise<HotelTema | null> }` (`HotelTema` from `@/core/entities/hotel_tema`).
- [X] T003 [P] [PROD] Create `packages/api/src/core/repositories/hotels/in-memory/in_memory_hotel_tema_repository.ts`: `InMemoryHotelTemaRepository implements IHotelTemaRepository` with public `items: HotelTema[]`, `async save(tema: HotelTema): Promise<void>` (replace existing entry with same `hotel_id`; one theme per hotel) and `find_by_hotel_id` returning the entry whose `hotel_id` matches exactly, else `null`.
- [X] T004 [P] [PROD] Create `packages/api/src/core/repositories/hotels/implementation/postgres_hotel_tema_repository.ts`: `PostgresHotelTemaRepository implements IHotelTemaRepository`, constructor `(private readonly db: DB)` (same `DB` type as `postgres_hotel_repository.ts`); `find_by_hotel_id` uses `this.db.hotelTema.findUnique({ where: { hotel_id } })` and maps the row with `new HotelTema(row)`; returns `null` when absent. No business logic.

**Checkpoint**: api compiles (`pnpm --filter api exec tsc --noEmit`).

---

## Phase 3: User Story 3 - Theme exposure restricted to the token's hotel (Priority: P1) — backend MVP

**Goal**: `GET /reservas/publico/:token` returns `tema` (8 whitelisted fields) of the reservation's hotel, or `null`.

**Independent Test**: With hotels A and B themed differently, requesting the endpoint with a token of each returns only that hotel's theme; no `id`, `hotel_id`, `created_at`, `updated_at`, `logo_escuro`, `favicon` keys; invalid token → 404 without `tema`.

### Tests (write first, must fail)

- [X] T005 [P] [US3] [TEST] In `packages/api/src/core/usecases/reservas/fnrh_use_cases.spec.ts` (`describe('BuscarFnrhPublicaUseCase')`), instantiate `new BuscarFnrhPublicaUseCase(reservas_repo, hotels_repo, temas_repo)` with a new `InMemoryHotelTemaRepository` and add: (a) hotel with theme → `view.tema` deep-equals exactly `{ logo_principal, cor_primaria, cor_secundaria, cor_fundo, cor_superficie, cor_texto_principal, cor_texto_secundario, cor_destaque }` with hotel A values (`Object.keys(view.tema)` has length 8, no `id`/`hotel_id`/`created_at`/`updated_at`/`logo_escuro`/`favicon`); (b) hotel without theme → `view.tema === null` and all other fields unchanged; (c) `logo_principal '   '` → `tema.logo_principal === null`; `logo_principal '  data:image/png;base64,iVBORw0KGgo=  '` → trimmed value; (d) use case built without `temas_repo` (two args) → `tema === null`; (e) isolation: hotels A and B both themed, token of a hotel A reservation → `tema.cor_primaria === '#7c3aed'`, token of a hotel B reservation → `'#16a34a'`; (f) invalid/inactive/expired token still rejects with `FnrhLinkInvalidoError` and `find_by_hotel_id` is not called (spy). Fails until T008.
- [X] T006 [P] [US3] [TEST] In `packages/api/src/routes/reservas/reservas_publicas_routes.spec.ts`, add a `vi.mock('@/core/repositories/hotels/implementation/postgres_hotel_tema_repository', ...)` returning a shared `InMemoryHotelTemaRepository` (same pattern as the hotel repo mock) and add: (a) `GET /reservas/publico/:token` for a themed hotel → 200 with `body.tema` equal to the 8 hotel A fields and none of `id`, `hotel_id`, `created_at`, `updated_at`, `logo_escuro`, `favicon` (seed the theme with `logo_escuro` and `favicon` non-null to prove stripping); (b) hotel without theme → 200 with `body.tema === null`; (c) cross-hotel isolation: two hotels/two tokens → each response carries only its own `cor_primaria`; (d) unknown token → 404 `{ message: 'Link de preenchimento da FNRH inválido ou expirado.' }` and no `tema` key. Fails until T009/T010.

### Implementation

- [X] T007 [US3] [PROD] In `packages/api/src/schemas/reservas/reservas_schema.ts` add `export const fnrh_tema_publico_schema = z.object({ logo_principal: z.string().nullable(), cor_primaria: z.string(), cor_secundaria: z.string(), cor_fundo: z.string(), cor_superficie: z.string(), cor_texto_principal: z.string(), cor_texto_secundario: z.string(), cor_destaque: z.string() })` (derived from `FnrhTemaPublico`, satisfies-typed against the contract) and add `tema: fnrh_tema_publico_schema.nullable()` to `fnrh_publica_view_schema`.
- [X] T008 [US3] [PROD] In `packages/api/src/core/usecases/reservas/buscar_fnrh_publica_use_case.ts` change the constructor to `(reservas_repo: IReservaRepository, hotels_repo?: IHotelRepository, temas_repo?: IHotelTemaRepository, status_service = new ReservaStatusService())`; after the existing guards, load `temas_repo?.find_by_hotel_id(reserva.hotel_id)` (the hotel id comes only from the reservation resolved by the token) and add `tema` to the returned view via a private `projetar_tema_publico(tema: HotelTema | null): FnrhTemaPublico | null` that copies only the 8 fields and maps a blank/whitespace `logo_principal` (after `trim()`) to `null`. Missing repo or theme → `tema: null` (rationale comment: hotel has no visual identity, front-end uses system default). Makes T005 pass.
- [X] T009 [US3] [PROD] In `packages/api/src/routes/reservas/reservas_publicas_routes.ts` instantiate `new PostgresHotelTemaRepository(db)` (import alias consistent with the other repos in the file) and pass it as the 3rd argument of `new BuscarFnrhPublicaUseCase(reservas_repo, hotels_repo, temas_repo)`. No other route change (404 mapping and rate limit untouched).
- [X] T010 [US3] [PROD] Run `pnpm --filter api exec vitest run src/routes/reservas/reservas_publicas_routes.spec.ts src/core/usecases/reservas/fnrh_use_cases.spec.ts` and make T006 pass (fix only wiring/schema issues in T007-T009 files).

**Checkpoint**: Backend delivers `tema`; US3 independently verifiable via HTTP.

---

## Phase 4: User Story 1 - Guest sees the hotel's brand colors and logo (Priority: P1)

**Goal**: Public FNRH page applies the hotel palette (incl. portals, over dark mode) and shows the logo; palette removed on leaving the page.

**Independent Test**: Open `/fnrh/fnrh-tema` (themed MSW token): logo visible, `document.documentElement` has `--primary: #7c3aed` and `--background: #fdf4ff`; navigating away removes them.

### Tests (write first, must fail)

- [X] T011 [P] [US1] [TEST] MSW foundations in `packages/web/src/mocks/fnrh/fnrh_handlers.ts`: export `TOKEN_FNRH_TEMA = 'fnrh-tema'` (view = existing `fnrh_view` with `hotel_nome 'Hotel Ametista'` and `tema` = hotel A values), `TOKEN_FNRH_TEMA_SEM_LOGO = 'fnrh-tema-sem-logo'` (hotel A colors, `logo_principal: null`), `TOKEN_FNRH_LOGO_INVALIDO = 'fnrh-logo-invalido'` (hotel A colors, `logo_principal: 'https://invalid.local/logo-quebrado.png'`); export the fixtures `fnrh_view_com_tema`, `tema_hotel_a_fixture`; default `TOKEN_FNRH_VALIDO` keeps `tema: null`; unknown tokens keep returning 404.
- [X] T012 [P] [US1] [TEST] Create `packages/web/src/lib/tema_publico_fnrh.spec.ts` for `cor_hex_valida`, `cor_contraste`, `resolver_variaveis_tema_publico`, `TEMA_PADRAO_SISTEMA`: (a) `cor_hex_valida` true for `#fff`, `#7C3AED`; false for `''`, `'7c3aed'`, `'#12345'`, `'#gggggg'`, `null`/`undefined`; (b) `cor_contraste('#1e1b4b') === '#ffffff'`, `cor_contraste('#fde047') === '#0f172a'`, `cor_contraste('#ffffff') === '#0f172a'`, `cor_contraste('#000000') === '#ffffff'`; (c) `resolver_variaveis_tema_publico(null)` returns `{}`; (d) with hotel A theme returns exactly the keys `--primary`, `--primary-foreground`, `--ring`, `--primary-text`, `--secondary`, `--secondary-foreground`, `--background`, `--card`, `--popover`, `--muted`, `--foreground`, `--card-foreground`, `--popover-foreground`, `--muted-foreground`, `--accent`, `--accent-foreground` with mapping per `data-model.md` (`--primary`/`--ring`/`--primary-text` = `#7c3aed`, `--background` = `#fdf4ff`, `--card`/`--popover`/`--muted` = `#faf5ff`, `--foreground`/`--card-foreground`/`--popover-foreground` = `#1e1b4b`, `--muted-foreground` = `#475569`, `--accent` = `#f59e0b`, foregrounds = `cor_contraste` of their background); (e) never returns status/destructive/border keys (`--success`, `--warning`, `--info`, `--destructive`, `--border`). Fails until T016.
- [X] T013 [P] [US1] [TEST] Create `packages/web/src/hooks/use_tema_publico.spec.tsx` (`renderHook`): (a) with hotel A theme, after render `document.documentElement.style.getPropertyValue('--primary') === '#7c3aed'` and `'--background' === '#fdf4ff'`; (b) with `document.documentElement.classList.add('dark')` the inline values are still set and the `dark` class and `localStorage['roomio-theme']` are untouched; (c) `unmount()` removes every property it set (`getPropertyValue('--primary') === ''`); (d) rerender from theme to `null` removes the properties; (e) with `null` sets nothing. Clean `documentElement` style/class in `afterEach`. Fails until T017.
- [X] T014 [P] [US1] [TEST] Create `packages/web/src/components/reservas/marca_hotel_fnrh_publica.spec.tsx` (use `stub_image_loaded` from `src/tests/utils/stub_image_loaded.ts` + `vi.unstubAllGlobals()` in `afterEach`): with `logo_src` loaded → `img` with `alt 'Hotel Ametista'` (`getByRole('img', { name: 'Hotel Ametista' })`) and `data-testid="fnrh-logo-hotel"`, and no `fnrh-icone-hotel`. Fails until T018.
- [X] T015 [P] [US1] [TEST] In `packages/web/src/pages/public/fnrh/fnrh_publica_page.spec.tsx` (keep the file's existing `vi.mocked(reservasService.getFnrhPublica)` approach and add `stub_image_loaded`) add: (a) themed view (hotel A) → heading `'Hotel Ametista'` visible, logo `img` named `'Hotel Ametista'` visible, `document.documentElement.style.getPropertyValue('--primary') === '#7c3aed'`; (b) after `unmount()` the property is `''`. Fails until T019.

### Implementation

- [X] T016 [US1] [PROD] Create `packages/web/src/lib/tema_publico_fnrh.ts`: `export const TEMA_PADRAO_SISTEMA` (named constants equal to the light values in `packages/ui/src/styles/tokens.css` for every mapped variable), `export const COR_CONTRASTE_CLARA = '#ffffff'`, `export const COR_CONTRASTE_ESCURA = '#0f172a'`, `cor_hex_valida(valor: string | null | undefined): boolean` (regex `/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/`), `cor_contraste(hex: string): string` (WCAG relative luminance; returns the constant with higher contrast ratio), `resolver_variaveis_tema_publico(tema: FnrhTemaPublico | null): Record<string, string>` per plan Design Notes. Makes T012 pass.
- [X] T017 [US1] [PROD] Create `packages/web/src/hooks/use_tema_publico.ts`: `export function useTemaPublico(tema: FnrhTemaPublico | null): void` computing variables with `useMemo(resolver_variaveis_tema_publico)`, and in `useEffect` setting each with `document.documentElement.style.setProperty(nome, valor)`; cleanup removes exactly those names with `removeProperty`. Must not touch the `dark` class, `ThemeContext` or `localStorage`. Makes T013 pass.
- [X] T018 [US1] [PROD] Create `packages/web/src/components/reservas/marca_hotel_fnrh_publica.tsx`: `export function MarcaHotelFnrhPublica({ hotel_nome, logo_src }: { hotel_nome: string; logo_src: string | null })`; uses `useCarregamentoImagem(logo_src)` from `@/hooks/use_carregamento_imagem`; when state is `'carregada'` renders `<img src alt={hotel_nome} data-testid="fnrh-logo-hotel" className="h-10 max-h-10 w-auto max-w-40 object-contain" />`; otherwise renders the current icon box (`flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary` with lucide `Hotel`, `data-testid="fnrh-icone-hotel"`, `aria-hidden`). Makes T014 pass.
- [X] T019 [US1] [PROD] In `packages/web/src/pages/public/fnrh/index.tsx`: call `useTemaPublico(fnrhView?.tema ?? null)` at the top level of `FnrhPublicaPage` before any early return; replace the header icon box (around lines 299-301) with `<MarcaHotelFnrhPublica hotel_nome={fnrhView.hotel_nome} logo_src={fnrhView.tema?.logo_principal ?? null} />`, keeping the `<h1>` with the hotel name. No other markup change. Makes T015 pass.

**Checkpoint**: US1 works with MSW themed tokens.

---

## Phase 5: User Story 2 - Fallback to the system default theme (Priority: P1)

**Goal**: No theme / no logo / broken logo / invalid color / loading / invalid link → current look.

**Independent Test**: Open `/fnrh/fnrh-valido` (`tema: null`): no inline `--primary` on `<html>`, icon `fnrh-icone-hotel` visible, heading = hotel name.

### Tests (write first, must fail where behavior is new)

- [X] T020 [P] [US2] [TEST] Extend `packages/web/src/lib/tema_publico_fnrh.spec.ts`: theme with `cor_primaria 'azul'` and `cor_fundo ''` → `--primary`/`--ring`/`--primary-text` equal `TEMA_PADRAO_SISTEMA['--primary']`, `--primary-foreground` = `cor_contraste` of that default, `--background` = `TEMA_PADRAO_SISTEMA['--background']`, while `--foreground` still `#1e1b4b` (per-color fallback, FR-008). Fails until T024 if not already covered by T016.
- [X] T021 [P] [US2] [TEST] Extend `packages/web/src/components/reservas/marca_hotel_fnrh_publica.spec.tsx`: (a) `logo_src null` → `fnrh-icone-hotel` present, no `img`; (b) image fails to load (stub `window.Image` dispatching `error`) → `fnrh-icone-hotel` present and no `img` element at all (no broken image); (c) while loading → icon shown, no `img`. Fails until T018 handles all states.
- [X] T022 [P] [US2] [TEST] Extend `packages/web/src/pages/public/fnrh/fnrh_publica_page.spec.tsx`: (a) view with `tema: null` → `document.documentElement.style.getPropertyValue('--primary') === ''`, `fnrh-icone-hotel` visible, heading is the hotel name; (b) themed view with `logo_principal: null` → `--primary` = `#7c3aed` and `fnrh-icone-hotel` visible; (c) while the query is pending (unresolved promise) and when it rejects (invalid link state "Ficha não disponível") → no inline `--primary` on `<html>`.

### Implementation

- [X] T023 [US2] [PROD] Adjust `packages/web/src/components/reservas/marca_hotel_fnrh_publica.tsx` if needed so `'ausente' | 'carregando' | 'falhou'` all render the icon and never an `<img>`. Makes T021 pass.
- [X] T024 [US2] [PROD] Adjust `packages/web/src/lib/tema_publico_fnrh.ts` / `packages/web/src/pages/public/fnrh/index.tsx` only if T020/T022 fail (per-color fallback through `cor_hex_valida` + `TEMA_PADRAO_SISTEMA`; hook called with `null` during loading/error). Add a rationale comment on the fallback.

**Checkpoint**: All three stories pass at unit/page level.

---

## Phase 6: E2E (one block per user story)

- [X] T025 [US1] [TEST] Create `packages/web/src/tests/fnrh/fnrh_publica_tema.e2e.ts` (`test.describe('FNRH pública: tema do hotel')`, MSW browser worker as in `fnrh_publica.e2e.ts`): US1 – `page.goto('/fnrh/fnrh-tema')` → heading `'Hotel Ametista'` visible; `page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim())` equals `'#7c3aed'`; with `localStorage['roomio-theme'] = 'dark'` set via `addInitScript` the value is still `'#7c3aed'` and `--background` is `'#fdf4ff'`; open a select on the guest form (e.g. document type) and assert the listbox `background-color` is `rgb(250, 245, 255)` (`cor_superficie '#faf5ff'`, differs from the default popover `#ffffff`). Data-URL logo may be asserted as `getByTestId('fnrh-logo-hotel')` visible.
- [X] T026 [US2] [TEST] In the same file: US2 – `/fnrh/fnrh-valido` → `--primary` equals the system default `'#00468c'` and `getByTestId('fnrh-icone-hotel')` visible; `/fnrh/fnrh-logo-invalido` → `fnrh-icone-hotel` visible and no `fnrh-logo-hotel`; `/fnrh/fnrh-tema-sem-logo` → `--primary` `'#7c3aed'` and icon visible; `/fnrh/token-inexistente` → "Ficha não disponível" with default `--primary`.
- [X] T027 [US3] [TEST] In the same file: US3 – intercept the `GET **/reservas/publico/fnrh-tema` response with `page.waitForResponse` and assert `Object.keys(body.tema).sort()` equals the 8 whitelisted fields; navigate from `/fnrh/fnrh-tema` to `/fnrh/fnrh-valido` in the same tab and assert `--primary` returns to `'#00468c'` (palette not leaked across pages/hotels).

---

## Phase 7: Polish & Cross-Cutting

- [X] T028 [PROD] Run `pnpm biome check --write packages/.contracts packages/api packages/web` and fix remaining issues; run `pnpm --filter api exec tsc --noEmit` and `pnpm --filter web exec tsc --noEmit`.
- [ ] T029 [PROD] Execute `specs/040-fnrh-public-theme/quickstart.md` manual steps 1-5 and confirm results.

---

## Dependencies & Execution Order

- T001 → everything. T002 → T003, T004 (parallel).
- US3 backend: T005, T006 (parallel, [TEST]) → T007 → T008 → T009 → T010.
- US1 web: T011-T015 (parallel [TEST]; need T001 only) → T016 → T017 → T018 → T019.
- US2: T020-T022 ([TEST], after T011) → T023, T024.
- E2E T025-T027 after T019/T024 (T027 response-shape check relies on MSW mirroring the contract; backend shape is covered by T006).
- T028, T029 last.
- Web phases (US1/US2) can proceed in parallel with US3 backend once T001 is done, because web depends only on the contract.

## Parallel Examples

- After T001: `T002–T004` (api) ‖ `T011–T015` (web tests).
- After T004: `T005 ‖ T006`.

## Implementation Strategy

1. MVP: T001-T010 (backend exposes `tema`) + T011-T019 (page themed). 
2. Harden fallbacks (US2) T020-T024.
3. E2E T025-T027, then Biome/quickstart.

## Task Ownership Summary

- **qa-tester ([TEST])**: T005, T006, T011, T012, T013, T014, T015, T020, T021, T022, T025, T026, T027
- **fullstack-specialist ([PROD])**: T001, T002, T003, T004, T007, T008, T009, T010, T016, T017, T018, T019, T023, T024, T028, T029
