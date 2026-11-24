# Web UI contract: Converter orçamento em reserva

## Quotes list (`pages/app/reservas/orcamentos/index.tsx`)

- Status column renders `OrcamentoStatusBadge` (`components/orcamentos/orcamento_status_badge.tsx`): labels Pendente, Aprovado, Cancelado, Expirado, Convertido; for `convertido` with `reserva`, a second line "Reserva {codigo}".
- Action column (no visible header):
  - `pendente` / `aprovado` / `cancelado` / `expirado`: share, edit, delete.
  - `convertido`: share only.
  - No "Converter em reserva" action on any row (removed by the 2026-11-24 change request; conversion starts from the edit page).

## Conversion modal (`components/orcamentos/modal_converter_orcamento.tsx`)

Props: `{ orcamento: Orcamento | null; open: boolean; onOpenChange(open: boolean): void }`.

- Title "Converter orçamento em reserva".
- Summary: lead name, phone (masked), email; check-in, check-out (dd/mm/aaaa), nights; adults, children, pets; meal plan; category; partner (when present); quoted total (BRL).
- Field "Suíte" (Select, required): rooms from `use_quartos_disponiveis_orcamento(orcamento)` — label `"{identificacao} ({limite_hospedes} hóspedes)"`.
- Loading state: skeleton with `role="status"`; empty state text "Nenhuma suíte disponível desta categoria para o período."; load error text "Não foi possível carregar as suítes disponíveis.".
- Buttons: "Cancelar" (closes), "Confirmar conversão" (disabled until a room is selected and while submitting).
- Success: `toast.success("Reserva {codigo} criada a partir do orçamento.")`, close, invalidate `['orcamentos']` and `['reservas']`.
- 409 with `alternativas`: `toast.error(message)`, keep open, clear selection, refetch rooms.
- 409 without `alternativas` (not eligible): `toast.error(message)`, close, invalidate `['orcamentos']`.
- Other 4xx: `toast.error(message)`, keep open.

## Hooks

- `hooks/use_converter_orcamento.ts`: `useConverterOrcamento()` → TanStack mutation over `orcamentosService.converter(id, { quarto_id })`.
- `hooks/use_quartos_disponiveis_orcamento.ts`: `useQuartosDisponiveisOrcamento(orcamento | null)` → query key `['orcamentos', id, 'quartos-disponiveis']`, calls `reservasService.disponibilidade({ check_in, check_out, regime_alimentacao_id, pessoas: adultos + criancas, parceiro_id })`, filters by `categoria_id === orcamento.categoria_quarto_id`; enabled only when `orcamento` is set.

## Service

- `api/orcamentos.service.ts`: `converter: (id: string, data: ConverterOrcamentoPayload) => api.post<Reserva>(\`/orcamentos/${id}/converter\`, data).then(r => r.data)`.

## Edit page (`pages/app/reservas/orcamentos/[id]/editar.tsx`)

- If loaded quote `status === 'convertido'`: `toast.error("Orçamentos convertidos não podem ser editados.")` and navigate to `/reservas/orcamentos`.
- Status Select offers Pendente, Aprovado, Cancelado, Expirado (typed with `OrcamentoStatusEditavel`; no Convertido).
- Conversion trigger: on save with status "Aprovado" while the loaded status is not `aprovado`, `PUT /orcamentos/:id` is sent with the other fields and the loaded status (never `aprovado`); for a legacy `aprovado` quote saved with status unchanged, `status` is omitted from the PUT. On PUT success with the trigger, the page opens `ModalConverterOrcamento` (`orcamento` = loaded quote) instead of `toast.success("Orçamento atualizado com sucesso!")`.
- Guard before submit: if the form status is `aprovado` and the loaded status is `cancelado` or `expirado`, `setError('status', { message: 'Somente orçamentos pendentes podem ser aprovados.' })` and stop: no PUT, no modal, no `POST /orcamentos/:id/converter`. `pendente` → "Aprovado" follows the trigger above.
- Legacy `aprovado` quote saved with status unchanged: PUT without `status`, regular success toast, no modal.
- Status Select `onValueChange` ignores empty values (`''` emitted before options register), so an unchanged status keeps the loaded value and the save succeeds.
- Tests: `[id]/editar_conversao.spec.tsx` covers the trigger, the legacy `aprovado` unchanged save (PUT without `status`, no modal) and the `cancelado`/`expirado` + "Aprovado" guard (inline error, no PUT/modal/POST).
- Modal `onOpenChange(false)`: invalidates `['orcamento', id]`; after a successful conversion the refetched `convertido` quote triggers the redirect above. Cancelling the modal converts nothing and the quote keeps its status.

## Public page (`pages/public/orcamento/index.tsx`)

- `status === 'convertido'`: show "Convertido em reserva" and hide the "Reservar Agora" footer.

## MSW (`mocks/orcamentos/orcamentos_handlers.ts`)

- Fixtures include one `convertido` quote with `reserva: { id, codigo: 'RES-0001' }`.
- `GET /orcamentos` and `GET /orcamentos/:id` handlers.
- `POST /orcamentos/:id/converter`: 201 with a `Reserva` fixture; scenario overrides (via `server.use`) for 409 conflict with `alternativas` and 409 not-eligible.
- `GET /reservas/disponibilidade` (in `mocks/reservas/reservas_handlers.ts`) returns rooms of at least two categories so the category filter is observable.
