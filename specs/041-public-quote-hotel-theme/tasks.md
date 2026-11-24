---
description: "Task list for Hotel Theme on the Public Quote Page"
---

# Tasks: Hotel Theme on the Public Quote Page

**Input**: Design documents from `specs/041-public-quote-hotel-theme/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/get_orcamento_publico.md, contracts/ui_public_quote_theme.md

**Tests**: Mandatory (TDD, constitution + CLAUDE.md). Every test task is written first and must fail (Red) before its production task.

**Ownership**: Tasks tagged **[TEST]** are for `qa-tester`. Untagged tasks are production tasks for `fullstack-specialist`.

**Working tree warning**: most files below already carry uncommitted spec 039 changes. Read each file before editing, change it additively and never revert unrelated hunks.

## Format: `[ID] [P?] [Story] [TEST?] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 (hotel colors), US2 (hotel logo), US3 (system-default fallback)

---

## Phase 1: Setup (Shared Contracts)

**Purpose**: Contract-first. Shared shapes before any consumer.

- [ ] T001 Add `export type HotelTemaPublico = Pick<HotelTemaDTO, 'logo_principal' | 'cor_primaria' | 'cor_secundaria' | 'cor_fundo' | 'cor_superficie' | 'cor_texto_principal' | 'cor_texto_secundario' | 'cor_destaque'>` (with a WHY comment: public, non-sensitive projection; no `id`, `hotel_id`, timestamps, `logo_escuro`, `favicon`) in `packages/.contracts/src/hotel_configuracao.ts`. If `specs/040-fnrh-public-theme` already added an equivalent shared type, reuse it instead of duplicating.
- [ ] T002 Add required field `tema: HotelTemaPublico | null` to `OrcamentoPublicoVisualizacao` (import `HotelTemaPublico` from `./hotel_configuracao.js`) in `packages/.contracts/src/orcamentos.ts`

---

## Phase 2: Foundational (API delivery of `tema` + fixtures)

**Purpose**: The public payload carries the quote's own hotel theme. Blocks every user story (all three render from `tema`).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Tests first (Red)

- [X] T003 [TEST] In `describe('BuscarOrcamentoPublicoUseCase')` of `packages/api/src/core/usecases/orcamentos/orcamentos_gestao_use_cases.spec.ts`, extend `build_publico` to accept an optional `tema` (stored on `hotel.tema`, including extra non-public keys such as `id`, `hotel_id`, `logo_escuro`, `favicon` to prove stripping) and add failing cases: (a) hotel with theme → `result.tema` deep-equals exactly the 8 public fields; (b) hotel without theme (`hotel.tema` undefined or null) → `result.tema === null`; (c) cross-hotel isolation: quotes of HOTEL_A (`cor_primaria #7c3aed`) and HOTEL_B (`#059669`) → token of A returns `#7c3aed` and token of B returns `#059669`. Uses `InMemoryOrcamentoRepository` only.
- [X] T004 [P] [TEST] In `packages/api/src/routes/orcamentos/orcamentos_routes.spec.ts` add failing `app.inject` cases (no JWT) by pushing `Orcamento` instances with `hotel.tema` into `orcamentos_repo.items`: (a) themed hotel → 200, `body.tema` equals the 8 stored values and `Object.keys(body.tema).sort()` equals exactly `['cor_destaque','cor_fundo','cor_primaria','cor_secundaria','cor_superficie','cor_texto_principal','cor_texto_secundario','logo_principal']`; (b) hotel without theme → 200, `body.tema === null`; (c) cross-hotel isolation with two hotels/themes → token of hotel A never returns hotel B's colors. Keep the existing 404 unknown-token test unchanged.

### Implementation (Green)

- [ ] T005 Add `tema?: HotelTemaPublico | null` to `OrcamentoProps['hotel']` (import type from `@hotelmind/contracts`) in `packages/api/src/core/entities/orcamento.ts`
- [ ] T006 [P] Add `hotel_tema_publico_schema = z.object({ logo_principal: z.string().nullable(), cor_primaria: z.string(), cor_secundaria: z.string(), cor_fundo: z.string(), cor_superficie: z.string(), cor_texto_principal: z.string(), cor_texto_secundario: z.string(), cor_destaque: z.string() })` and `tema: hotel_tema_publico_schema.nullable()` to `orcamento_publico_response_schema` in `packages/api/src/schemas/orcamentos/orcamentos_schema.ts`
- [ ] T007 In `packages/api/src/core/usecases/orcamentos/buscar_orcamento_publico_use_case.ts` add a private pure function `projetar_tema_publico(tema: HotelTemaPublico | null | undefined): HotelTemaPublico | null` that copies only the 8 public fields (returns `null` when absent) and set `tema: projetar_tema_publico(hotel?.tema)` in the returned view (makes T003 pass)
- [ ] T008 In `packages/api/src/core/repositories/orcamentos/implementation/postgres_orcamento_repository.ts`: in `find_by_token_publico` extend the `hotel` include with `tema: { select: { logo_principal: true, cor_primaria: true, cor_secundaria: true, cor_fundo: true, cor_superficie: true, cor_texto_principal: true, cor_texto_secundario: true, cor_destaque: true } }` (keep `enderecos`); in `map_row` map `hotel.tema` to the 8 fields when `row.hotel.tema` is present, `null` when the key is present but null, and leave it `undefined` for queries that do not include it
- [ ] T009 Run `pnpm --filter api exec vitest run src/core/usecases/orcamentos/orcamentos_gestao_use_cases.spec.ts src/routes/orcamentos/orcamentos_routes.spec.ts` and confirm T003/T004 pass (Green); run `pnpm --filter api exec tsc --noEmit` to confirm the contract change compiles

### Web fixtures (shared by all stories)

- [X] T010 [TEST] In `packages/web/src/mocks/orcamentos/orcamentos_handlers.ts`: add `tema: null` to `orcamento_publico` (and thus `orcamento_publico_convertido`); export `TOKEN_ORCAMENTO_TEMATIZADO = 'orcamento-tematizado'`, `TOKEN_ORCAMENTO_SEM_LOGO = 'orcamento-sem-logo'` and `TEMA_HOTEL_FIXTURE: HotelTemaPublico` (`cor_primaria '#7c3aed'`, `cor_secundaria '#64748b'`, `cor_fundo '#fff7ed'`, `cor_superficie '#ffffff'`, `cor_texto_principal '#0f172a'`, `cor_texto_secundario '#475569'`, `cor_destaque '#f59e0b'`, `logo_principal` = small inline SVG data URI); serve `{ ...orcamento_publico, token_publico, tema: TEMA_HOTEL_FIXTURE }` for the themed token and `{ ...TEMA_HOTEL_FIXTURE, logo_principal: null }` for the no-logo token in the `GET /orcamentos/publico/:token` handler
- [X] T011 [P] [TEST] Add `tema: null` to every `OrcamentoPublicoVisualizacao` mock object in `packages/web/src/pages/public/orcamento/orcamento_publico_page.spec.tsx` so existing tests compile and keep passing unchanged

**Checkpoint**: API returns `tema`; web fixtures compile with the new contract.

---

## Phase 3: User Story 1 - Guest sees the quote in the hotel's colors (Priority: P1) 🎯 MVP

**Goal**: With a saved theme, the public page uses the hotel palette (primary, background, surface, texts, accent, borders), with readable text on primary, regardless of the light/dark preference.

**Independent Test**: Open `/orcamento/orcamento-tematizado` and verify the "Reservar Agora" button background is `#7c3aed` and the page background is `#fff7ed`.

### Tests first (Red)

- [X] T012 [P] [US1] [TEST] Create `packages/web/src/lib/tema_publico.spec.ts` covering `resolver_estilo_tema_publico`, `cor_texto_sobre`, `cor_hex_valida`: `null` → `{}`; full theme → `--primary`, `--ring`, `--primary-text` = `cor_primaria`, `--background` and `--orcamento-fundo` = `cor_fundo`, `--card` and `--orcamento-superficie` = `cor_superficie`, `--foreground`, `--card-foreground`, `--orcamento-texto` = `cor_texto_principal`, `--muted-foreground` = `cor_texto_secundario`, `--border` = `cor_secundaria`, `--orcamento-destaque` = `cor_destaque`; `cor_texto_sobre('#1e3a8a') === '#ffffff'`, `cor_texto_sobre('#fde047') === '#0f172a'`, 3-digit `#fff` → `'#0f172a'`; `cor_hex_valida` accepts `#abc`/`#aabbcc`, rejects `red`, `#abcd`, `''`
- [X] T013 [P] [US1] [TEST] In `packages/web/src/pages/public/orcamento/orcamento_publico_page.spec.tsx` add failing cases with a themed mock (`tema` = primary `#7c3aed`, fundo `#fff7ed`): `screen.getByTestId('orcamento-publico')` has inline style `--primary: #7c3aed` and `--orcamento-fundo: #fff7ed` (`toHaveStyle` / `style.getPropertyValue`); `--primary-foreground` is `#ffffff`; the "Reservar Agora" button does not carry the `text-white` class
- [X] T014 [P] [US1] [TEST] In `packages/web/src/tests/orcamentos/orcamento_publico.e2e.ts` add test "aplica as cores do hotel": `page.goto('/orcamento/orcamento-tematizado')`, assert the `Reservar Agora` button computed `background-color` is `rgb(124, 58, 237)` and the `data-testid="orcamento-publico"` element computed `background-color` is `rgb(255, 247, 237)`; then set `localStorage` `theme='dark'`, reload, and assert the same button color (hotel palette wins over dark preference)

### Implementation (Green)

- [ ] T015 [US1] Create `packages/web/src/lib/tema_publico.ts` exporting `cor_hex_valida(valor)` (regex `/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/` as named constant), `cor_texto_sobre(cor_hex): '#ffffff' | '#0f172a'` (WCAG relative luminance, pick higher contrast; named constants for both colors) and `resolver_estilo_tema_publico(tema: HotelTemaPublico | null): CSSProperties` per the map in `specs/041-public-quote-hotel-theme/data-model.md`; omit variables of invalid colors (WHY comment: per-color fallback to system default, FR-006); no `as` casts (type custom properties via `Record<\`--${string}\`, string>`) (makes T012 pass)
- [ ] T016 [US1] In `packages/web/src/pages/public/orcamento/index.tsx` (ready state only): wrap the page root with `data-testid="orcamento-publico"` and `style={resolver_estilo_tema_publico(orcamento.tema)}`; replace `bg-slate-50` with `bg-[var(--orcamento-fundo,theme(colors.slate.50))]`, `bg-white`/`bg-white/95` with `bg-[var(--orcamento-superficie,theme(colors.white))]` (keep the `/95` translucency via the same variable where it exists), `bg-slate-100/60` card headers with a surface-variable class carrying the current value as fallback, `text-slate-700/800/900` with `text-[var(--orcamento-texto,theme(colors.slate.800))]` equivalents, the "Proposta Especial" eyebrow and coupon tag `text-primary` with `text-[var(--orcamento-destaque,var(--primary))]`; remove `text-white` from the "Reservar Agora" button; leave loading and not-found branches untouched (makes T013/T014 pass and keeps existing tests green)

**Checkpoint**: US1 independently demoable with the themed MSW token.

---

## Phase 4: User Story 2 - Guest sees the hotel's logo (Priority: P2)

**Goal**: Header and footer show `tema.logo_principal` with the hotel display name as alt text; failed load falls back to the default icon.

**Independent Test**: Open `/orcamento/orcamento-tematizado` and verify two images named after the hotel (header, footer) and no default icon.

### Tests first (Red)

- [X] T017 [P] [US2] [TEST] Create `packages/web/src/components/orcamentos/marca_hotel_orcamento.spec.tsx` (mock `@/hooks/use_carregamento_imagem` to control state): `logoSrc` set + state `carregando`/`carregada` → `getByRole('img', { name: 'Hotel Aurora' })` and no `marca-hotel-icone-padrao`; state `falhou` → `getByTestId('marca-hotel-icone-padrao')` and no `img`; `logoSrc` `null` and `'   '` → default icon; renders for both `variante='cabecalho'` and `variante='rodape'`
- [X] T018 [P] [US2] [TEST] In `packages/web/src/pages/public/orcamento/orcamento_publico_page.spec.tsx` add failing cases: themed mock with `logo_principal` and `hotel_nome_fantasia` → `getAllByRole('img', { name: <display name> })` has length 2 and both have `src` equal to `tema.logo_principal`; with `tema` present but `hotel_nome_fantasia` absent, the `alt` falls back to `hotel_nome`
- [X] T019 [P] [US2] [TEST] In `packages/web/src/tests/orcamentos/orcamento_publico.e2e.ts` add test "exibe o logo do hotel": on `/orcamento/orcamento-tematizado` two images named "Hotel Fazenda Paraíso" are visible; on `/orcamento/orcamento-sem-logo` no image role and the default icon (`data-testid="marca-hotel-icone-padrao"`) is visible twice

### Implementation (Green)

- [ ] T020 [US2] Create `packages/web/src/components/orcamentos/marca_hotel_orcamento.tsx` exporting `MarcaHotelOrcamento({ logoSrc, nomeHotel, variante })`: trim `logoSrc` (blank → null), call `useCarregamentoImagem` from `packages/web/src/hooks/use_carregamento_imagem.ts`, render `<img alt={nomeHotel} className="object-contain …">` sized to the slot (header `h-9`, footer `h-10`, max width bounded) unless source is null or state is `falhou`; otherwise render the current `Hotel` icon box (`bg-primary/10 text-primary`, `h-9 w-9` / `h-10 w-10`) with `data-testid="marca-hotel-icone-padrao"` (makes T017 pass)
- [ ] T021 [US2] In `packages/web/src/pages/public/orcamento/index.tsx` replace the inline `Hotel` icon boxes in header and footer with `<MarcaHotelOrcamento logoSrc={orcamento.tema?.logo_principal ?? null} nomeHotel={orcamento.hotel_nome_fantasia || orcamento.hotel_nome} variante="cabecalho|rodape" />`; drop the unused `Hotel` import (makes T018/T019 pass)

**Checkpoint**: US1 + US2 work independently.

---

## Phase 5: User Story 3 - Fallback to the system default (Priority: P2)

**Goal**: No theme → page identical to today; no logo → default icon with hotel colors; invalid color → per-color fallback; loading/not-found unchanged.

**Independent Test**: Open `/orcamento/orcamento-valido` (`tema: null`) and verify the primary button uses the system primary `#00468c` and both default icons are shown.

### Tests first (Red)

- [X] T022 [P] [US3] [TEST] In `packages/web/src/pages/public/orcamento/orcamento_publico_page.spec.tsx` add cases: `tema: null` → `orcamento-publico` element has no `--primary` / `--orcamento-fundo` inline variables and two `marca-hotel-icone-padrao` icons; theme with `logo_principal: null` → `--primary` set and two default icons; theme with `cor_primaria: 'azul'` (invalid) and valid `cor_fundo` → no `--primary` but `--orcamento-fundo` set; loading state (pending promise) and 404 state render without the `orcamento-publico` test id
- [X] T023 [P] [US3] [TEST] In `packages/web/src/tests/orcamentos/orcamento_publico.e2e.ts` add test "usa o padrão do sistema sem tema": on `/orcamento/orcamento-valido` the `Reservar Agora` button computed `background-color` is `rgb(0, 70, 140)` and `data-testid="marca-hotel-icone-padrao"` appears twice; keep the existing two tests unchanged

### Implementation (Green)

- [ ] T024 [US3] Verify in `packages/web/src/lib/tema_publico.ts` and `packages/web/src/pages/public/orcamento/index.tsx` that `tema: null` yields `{}`, invalid colors are omitted individually and loading/not-found branches carry no theme style; fix any gap until T022/T023 pass without changing the pre-existing assertions in `orcamento_publico_page.spec.tsx` (SC-003)

**Checkpoint**: All three stories pass independently.

---

## Phase 6: Polish & Cross-Cutting

- [ ] T025 [TEST] Run only the feature specs: `pnpm --filter api exec vitest run src/core/usecases/orcamentos/orcamentos_gestao_use_cases.spec.ts src/routes/orcamentos/orcamentos_routes.spec.ts`; `pnpm --filter web exec vitest run src/lib/tema_publico.spec.ts src/components/orcamentos/marca_hotel_orcamento.spec.tsx src/pages/public/orcamento/orcamento_publico_page.spec.tsx`; `pnpm --filter web exec playwright test src/tests/orcamentos/orcamento_publico.e2e.ts`
- [ ] T026 Run `pnpm --filter web exec tsc --noEmit` and `pnpm --filter api exec tsc --noEmit` to catch any other `OrcamentoPublicoVisualizacao` consumer missing `tema`
- [ ] T027 Run Biome on changed files: `pnpm exec biome check --write packages/.contracts/src/hotel_configuracao.ts packages/.contracts/src/orcamentos.ts packages/api/src/core/entities/orcamento.ts packages/api/src/core/usecases/orcamentos/buscar_orcamento_publico_use_case.ts packages/api/src/core/repositories/orcamentos/implementation/postgres_orcamento_repository.ts packages/api/src/schemas/orcamentos/orcamentos_schema.ts packages/api/src/core/usecases/orcamentos/orcamentos_gestao_use_cases.spec.ts packages/api/src/routes/orcamentos/orcamentos_routes.spec.ts packages/web/src/lib/tema_publico.ts packages/web/src/lib/tema_publico.spec.ts packages/web/src/components/orcamentos/marca_hotel_orcamento.tsx packages/web/src/components/orcamentos/marca_hotel_orcamento.spec.tsx packages/web/src/pages/public/orcamento/index.tsx packages/web/src/pages/public/orcamento/orcamento_publico_page.spec.tsx packages/web/src/mocks/orcamentos/orcamentos_handlers.ts packages/web/src/tests/orcamentos/orcamento_publico.e2e.ts`
- [ ] T028 Walk through `specs/041-public-quote-hotel-theme/quickstart.md` manual validation steps 1-7

---

## Dependencies & Execution Order

- **Phase 1 (T001-T002)** → **Phase 2** (T003-T004 Red → T005-T008 Green → T009; T010-T011 after T002) → **US1, US2, US3** → **Phase 6**.
- US1, US2 and US3 depend only on Phase 2. They touch the same page file (`index.tsx`) and page spec, so their page-level tasks run sequentially in story order (T016 → T021 → T024; T013 → T018 → T022).
- Within each story: [TEST] tasks first and failing, then production tasks.

### Parallel opportunities

- T004 ∥ T003 (different spec files); T006 ∥ T005; T011 ∥ T010.
- US1: T012 ∥ T013 ∥ T014. US2: T017 ∥ T018 (different files) ∥ T019. US3: T022 ∥ T023.
- Helper (T015) and component (T020) are independent files and can be built in parallel by different agents once their specs exist.

## Implementation Strategy

1. MVP = Phase 1 + Phase 2 + US1 (hotel colors).
2. Add US2 (logo), then US3 (fallback hardening; most behaviour already falls out of US1/US2).
3. Polish: targeted tests, type-check, Biome. Never commit without explicit user approval.
