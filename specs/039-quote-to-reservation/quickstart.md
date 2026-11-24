# Quickstart: Converter orçamento em reserva

## Prerequisites

- `pnpm install` at the repo root; PostgreSQL running with the API `.env` configured.
- Apply the migration: `pnpm --filter api exec prisma migrate dev` (adds `reservas.orcamento_id`).

## Automated validation (run only the feature specs)

API (`packages/api`):

```bash
pnpm exec vitest run src/core/entities/orcamento.spec.ts
pnpm exec vitest run src/core/usecases/orcamentos/converter_orcamento_em_reserva_use_case.spec.ts
pnpm exec vitest run src/core/usecases/orcamentos/orcamentos_gestao_use_cases.spec.ts
pnpm exec vitest run src/routes/orcamentos/orcamentos_conversao_routes.spec.ts
```

Web (`packages/web`):

```bash
pnpm exec vitest run src/components/orcamentos/modal_converter_orcamento.spec.tsx src/components/orcamentos/orcamento_status_badge.spec.tsx
pnpm exec vitest run src/hooks/use_converter_orcamento.spec.tsx src/hooks/use_quartos_disponiveis_orcamento.spec.tsx
pnpm exec vitest run src/pages/app/reservas/orcamentos/orcamentos_conversao.spec.tsx
pnpm exec vitest run "src/pages/app/reservas/orcamentos/[id]/editar_conversao.spec.tsx"
pnpm exec playwright test src/tests/orcamentos/converter_orcamento.e2e.ts
```

Biome: `pnpm biome check --write packages/.contracts packages/api packages/web`.

## Manual validation

1. Log in to web as a user of hotel A; create a quote (pendente) for a future period in a category with a free room.
2. In "Orçamentos", open the quote's edit screen (the list has no convert action), change "Situação do Orçamento" to "Aprovado" and save: the modal lists only free rooms of that category. Pick one and confirm.
3. Expect toast "Reserva RES-XXXX criada a partir do orçamento." and a redirect to the list ("Orçamentos convertidos não podem ser editados."); the row shows "Convertido / Reserva RES-XXXX" with only share actions. Repeating step 2 and cancelling the modal leaves the quote `pendente`. On a `cancelado` or `expirado` quote, choosing "Aprovado" and saving shows "Somente orçamentos pendentes podem ser aprovados." under the status field and saves nothing; saving any quote with the status unchanged succeeds.
4. Open "Reservas": the new reservation is "A confirmar" with the quoted total and dates.
5. Via API: `PUT /orcamentos/:id` and `DELETE /orcamentos/:id` for the converted quote → 409; `POST /orcamentos/:id/converter` again → 409; `PUT /orcamentos/:id` with `status: 'aprovado'` on a pending quote → 400.
6. Log in as hotel B and call `POST /orcamentos/{hotel A quote id}/converter` → 404.
7. Open the public link of the converted quote: shows "Convertido em reserva", no "Reservar Agora".
