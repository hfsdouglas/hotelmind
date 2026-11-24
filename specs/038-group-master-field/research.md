# Research: Campo "Master" no cadastro de grupos

## R-1 Value representation

- **Decision**: `master` stored as `CHAR(1)` with values `'S' | 'N'`, typed in contracts as `GrupoMaster = 'S' | 'N'`.
- **Rationale**: Mirrors the existing `status` column on the same model (`Char(1)`, `'S'/'N'`), keeps Zod schemas (`z.enum(['S','N'])`), web payloads and API consumers uniform.
- **Alternatives**: `Boolean` (used by `regimes_alimentacao.ativo`) rejected for intra-model inconsistency.

## R-2 Default and backfill

- **Decision**: DB default `'N'`, `NOT NULL`; the `ADD COLUMN ... DEFAULT 'N' NOT NULL` statement backfills existing rows. Create schema default `'N'`; repository create falls back to `'N'`.
- **Rationale**: Spec FR-005/FR-009, safe for existing data.

## R-3 Migration ordering

- **Decision**: New migration `20261124130000_add_master_to_grupos`, timestamp after `20261124120000_add_avatar_to_users` (feature 037, uncommitted). Generated with `pnpm --filter api exec prisma migrate dev --name add_master_to_grupos --create-only` and then renamed/kept; it only touches `grupos`.
- **Rationale**: Avoids conflict with 037; migrations are independent tables.

## R-4 Update semantics

- **Decision**: `master` optional in update body; repository applies it only when `!== undefined` (same pattern as `status`).
- **Rationale**: FR-006 (partial updates preserve value).

## R-5 Response serialization

- **Decision**: Add `master: z.enum(['S','N'])` to `create_group_response_schema`, `group_item_schema` (list) and `group_schema` (detail/update, in `groups_routes.ts`). Fastify zod type provider strips unknown fields, so omitting it from any response schema would hide the field.

## R-6 UI pattern

- **Decision**: New `GrupoMasterField` component (`components/grupos/grupo_master_field.tsx`), controlled (`value`, `onChange`, optional `disabled`), rendered via React Hook Form `Controller`. Markup: `<Label id="master-label">Master</Label>` + `div role="radiogroup" aria-labelledby="master-label"` with native `input type="radio" name="master"` ids `master_sim`/`master_nao`, `Label htmlFor`, class `h-4 w-4 cursor-pointer accent-primary` (pattern from `regimes_alimentacao/novo.tsx`).
- **Rationale**: `packages/ui` has no RadioGroup primitive; native radios give arrow-key navigation and accessibility for free. Extracting avoids duplication between novo/editar and respects the "no components in pages" rule.
- **Alternatives**: Add a shadcn RadioGroup to `packages/ui` — rejected as scope creep for a single field.

## R-7 Edit form initialization

- **Decision**: `editar.tsx` `reset()` maps `master: grupo.master`; form `useForm` gets `defaultValues: { status: 'S', master: 'N' }` on novo. The Controller re-renders the radio after `reset`.

## R-8 MSW coverage for E2E

- **Decision**: Create `mocks/grupos/grupos_handlers.ts` with an in-memory store implementing `GET /rotas`, `GET/POST /grupos`, `GET/PUT /grupos/:id`, `GET/PUT /grupos/:id/rotas`; move the existing `GET /grupos` handler out of `usuarios_handlers.ts` (same empty initial store, so the users E2E keeps working).
- **Rationale**: Today only `GET /grupos` is mocked, so no E2E for the group form is possible; front-end rules require one handler file per domain.

## R-9 Seed

- **Decision**: `hotel_seed.ts` creates the "Administrador" group with `master: 'S'`. Informational only.
