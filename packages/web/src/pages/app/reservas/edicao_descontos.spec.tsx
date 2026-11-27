import type { QuartoDisponivel, Reserva } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parceirosComerciaisService } from '@/api/parceiros_comerciais.service'
import { regimesAlimentacaoService } from '@/api/regimes_alimentacao.service'
import { reservasService } from '@/api/reservas.service'
import {
  DISCOUNT_AUTHORIZATION_TOKEN,
  VALID_MASTER_PASSWORD,
} from '@/mocks/auth/discount_authorization_handlers'
import {
  AuthSessionProvider,
  type DiscountPolicySession,
  LIMIT_10_POLICY,
  MASTER_POLICY,
  UNLIMITED_POLICY,
} from '@/tests/utils/auth_session'
import { EditarReservaPage } from './[id]/editar'

vi.mock('@/api/reservas.service', () => ({
  reservasService: {
    get: vi.fn(),
    update: vi.fn(),
    disponibilidade: vi.fn(),
  },
}))

vi.mock('@/api/regimes_alimentacao.service', () => ({
  regimesAlimentacaoService: { list: vi.fn() },
}))

vi.mock('@/api/parceiros_comerciais.service', () => ({
  parceirosComerciaisService: { list: vi.fn() },
}))

function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

/** Edição de reserva: grid de diárias, descontos e cupom (CA03-CA12). */
describe('EditarReservaPage - grid de diárias e descontos (edição)', () => {
  const night = (
    data: string,
    discount_percentage: number,
    net_value: string
  ) => ({
    data,
    tarifario_id: 't-1',
    tarifario_nome: 'Tarifa Fim de Ano',
    valor_diaria: net_value,
    gross_value: '200.00',
    discount_percentage,
    net_value,
  })

  // 3 nights x 200,00 with 10% on the 2nd night, coupon VERAO10.
  const saved_daily = {
    id: 'res-edit',
    hotel_id: 'hotel-1',
    codigo: 'RES-0500',
    titular_nome: 'Fernanda Montenegro',
    titular_telefone: '21999990000',
    titular_email: 'fernanda@exemplo.com',
    quarto_id: '22222222-2222-4222-8222-222222222101',
    regime_alimentacao_id: '11111111-1111-4111-8111-111111111111',
    parceiro_id: null,
    parceiro_comercial_id: null,
    check_in: '2026-12-01',
    check_out: '2026-12-04',
    quantidade_adultos: 2,
    quantidade_criancas: 0,
    quantidade_pets: 0,
    valor_total: '580.00',
    gross_total: '600.00',
    discount_total: '20.00',
    discount_type: null,
    discount_value: null,
    discount_authorized_by_id: null,
    cupom_desconto: 'VERAO10',
    detalhamento_diarias: [
      night('2026-12-01', 0, '200.00'),
      night('2026-12-02', 10, '180.00'),
      night('2026-12-03', 0, '200.00'),
    ],
    status: 'a_confirmar',
    token_fnrh: 'fnrh-500',
    token_fnrh_ativo: true,
    fnrh_enviada_em: null,
    fichas_preenchidas: 0,
    total_hospedes: 2,
    observacoes: null,
    quarto: {
      id: '22222222-2222-4222-8222-222222222101',
      identificacao: '101',
      categoria_nome: 'Suíte Luxo',
    },
    regime_alimentacao: {
      id: '11111111-1111-4111-8111-111111111111',
      titulo: 'Café da Manhã',
      cor_pulseira: '#3B82F6',
    },
    hospedes: [],
    criado_em: '2026-11-01T12:00:00.000Z',
    atualizado_em: '2026-11-01T12:00:00.000Z',
  } as unknown as Reserva

  const saved_general_value = {
    ...saved_daily,
    valor_total: '500.00',
    discount_total: '100.00',
    discount_type: 'valor',
    discount_value: 100,
    discount_authorized_by_id: 'master-1',
    detalhamento_diarias: [
      night('2026-12-01', 16.67, '166.67'),
      night('2026-12-02', 16.67, '166.67'),
      night('2026-12-03', 16.66, '166.66'),
    ],
  } as unknown as Reserva

  const saved_above_limit = {
    ...saved_daily,
    valor_total: '570.00',
    discount_total: '30.00',
    discount_authorized_by_id: 'master-1',
    detalhamento_diarias: [
      night('2026-12-01', 0, '200.00'),
      night('2026-12-02', 15, '170.00'),
      night('2026-12-03', 0, '200.00'),
    ],
  } as unknown as Reserva

  function available_nights(valor: string) {
    return ['2026-12-01', '2026-12-02', '2026-12-03'].map(data => ({
      data,
      tarifario_id: 't-1',
      tarifario_nome: 'Tarifa Fim de Ano',
      valor_diaria: valor,
    }))
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(regimesAlimentacaoService.list).mockResolvedValue({
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          hotel_id: 'hotel-1',
          titulo: 'Café da Manhã',
          descricao: 'Incluso',
          cor_pulseira: '#3B82F6',
          ativo: true,
          criado_em: '2026-01-01T00:00:00Z',
          atualizado_em: '2026-01-01T00:00:00Z',
        },
      ],
      meta: { total: 1, pagina: 1, limite: 10, ultima_pagina: 1 },
    } as never)
    vi.mocked(parceirosComerciaisService.list).mockResolvedValue({
      data: [],
      meta: { total: 0, pagina: 1, limite: 10, ultima_pagina: 1 },
    } as never)
    vi.mocked(reservasService.disponibilidade).mockResolvedValue([
      {
        quarto_id: '22222222-2222-4222-8222-222222222101',
        identificacao: '101',
        categoria_nome: 'Suíte Luxo',
        limite_hospedes: 3,
        valor_total: '600.00',
        nights: available_nights('200.00'),
      },
      {
        quarto_id: '22222222-2222-4222-8222-222222222102',
        identificacao: '102',
        categoria_nome: 'Suíte Luxo',
        limite_hospedes: 3,
        valor_total: '900.00',
        nights: available_nights('300.00'),
      },
    ] as QuartoDisponivel[])
  })

  async function render_edit(
    saved: Reserva,
    policy: DiscountPolicySession = MASTER_POLICY
  ) {
    vi.mocked(reservasService.get).mockResolvedValue(saved)
    vi.mocked(reservasService.update).mockResolvedValue(saved)
    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionProvider policy={policy}>
          <MemoryRouter initialEntries={[`/reservas/${saved.id}/editar`]}>
            <Routes>
              <Route
                path="/reservas/:id/editar"
                element={<EditarReservaPage />}
              />
              <Route path="/reservas/:id" element={<p>Detalhe da reserva</p>} />
            </Routes>
          </MemoryRouter>
        </AuthSessionProvider>
      </QueryClientProvider>
    )
    await screen.findByRole('table')
  }

  function discount_fields() {
    return screen.getAllByLabelText(/^Desc\. \(%\)/)
  }

  async function save(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: 'Salvar Alterações' }))
  }

  function sent_payload() {
    expect(reservasService.update).toHaveBeenCalledTimes(1)
    return vi.mocked(reservasService.update).mock.calls[0][1] as Record<
      string,
      unknown
    >
  }

  describe('prefill (CA03, RF10)', () => {
    it('shows the saved percentages, net values and net total', async () => {
      await render_edit(saved_daily)

      expect(discount_fields().map(f => (f as HTMLInputElement).value)).toEqual(
        ['0', '10', '0']
      )
      expect(screen.getByText(/180,00/)).toBeInTheDocument()
      expect(screen.getByText(/Total líquido/).textContent).toContain('580,00')
    })

    it('shows the saved coupon in a single coupon field (no duplicate)', async () => {
      await render_edit(saved_daily)

      const fields = screen.getAllByLabelText(/cupom/i)
      expect(fields).toHaveLength(1)
      expect(fields[0]).toHaveDisplayValue('VERAO10')
    })

    it('shows the saved R$ general discount value', async () => {
      await render_edit(saved_general_value)

      expect(screen.getByLabelText('Desconto geral')).toHaveDisplayValue('100')
      expect(screen.getByText(/Total líquido/).textContent).toContain('500,00')
    })
  })

  describe('payload do PUT (CA04-CA08)', () => {
    it('does not send discounts when only the holder name changes (CA04)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.clear(screen.getByLabelText(/Nome Completo/))
      await user.type(screen.getByLabelText(/Nome Completo/), 'Fernanda Lima')
      await save(user)

      await waitFor(() => expect(reservasService.update).toHaveBeenCalled())
      const payload = sent_payload()
      expect(payload.titular_nome).toBe('Fernanda Lima')
      expect(payload).not.toHaveProperty('general_discount')
      expect(payload).not.toHaveProperty('daily_discounts')
      expect(payload).not.toHaveProperty('discount_authorization_token')
    })

    it('sends the changed per-night percentage (CA05)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.clear(discount_fields()[1])
      await user.type(discount_fields()[1], '5')
      await save(user)

      await waitFor(() => expect(reservasService.update).toHaveBeenCalled())
      expect(sent_payload().daily_discounts).toEqual([
        { data: '2026-12-02', discount_percentage: 5 },
      ])
    })

    it('sends the general percentage discount (CA06)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.clear(screen.getByLabelText('Desconto geral'))
      await user.type(screen.getByLabelText('Desconto geral'), '8')
      await save(user)

      await waitFor(() => expect(reservasService.update).toHaveBeenCalled())
      expect(sent_payload().general_discount).toEqual({
        type: 'percentual',
        value: 8,
      })
    })

    it('sends daily_discounts [] and general_discount null when everything is zeroed (CA07)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.clear(discount_fields()[1])
      await user.type(discount_fields()[1], '0')
      await save(user)

      await waitFor(() => expect(reservasService.update).toHaveBeenCalled())
      const payload = sent_payload()
      expect(payload.daily_discounts).toEqual([])
      expect(payload.general_discount).toBeNull()
    })

    it('recalculates the gross from the chosen suite nights and zeroes the discounts (CA08)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.click(await screen.findByRole('button', { name: /Suíte 102/ }))

      await waitFor(() =>
        expect(screen.getAllByText(/300,00/).length).toBeGreaterThanOrEqual(3)
      )
      expect(discount_fields().map(f => (f as HTMLInputElement).value)).toEqual(
        ['0', '0', '0']
      )
      await save(user)
      await waitFor(() => expect(reservasService.update).toHaveBeenCalled())
      const payload = sent_payload()
      expect(payload.quarto_id).toBe('22222222-2222-4222-8222-222222222102')
      expect(payload).not.toHaveProperty('daily_discounts')
      expect(payload).not.toHaveProperty('general_discount')
    })
  })

  describe('limite de desconto (CA09-CA11)', () => {
    it('does not open the modal when leaving the grid unchanged and saves without discounts (CA09)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_above_limit, LIMIT_10_POLICY)

      await user.click(discount_fields()[1])
      await user.click(screen.getByLabelText(/Nome Completo/))

      expect(screen.queryByRole('dialog')).toBeNull()
      await save(user)
      await waitFor(() => expect(reservasService.update).toHaveBeenCalled())
      const payload = sent_payload()
      expect(payload).not.toHaveProperty('daily_discounts')
      expect(payload).not.toHaveProperty('discount_authorization_token')
    })

    it('opens the modal on blur after raising a discount above the limit, and cancel limits it (CA10)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_above_limit, LIMIT_10_POLICY)

      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '25')
      await user.click(screen.getByLabelText(/Nome Completo/))
      const dialog = await screen.findByRole('dialog')
      await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(discount_fields()[0]).toHaveDisplayValue('10')
    })

    it('sends discount_authorization_token after the master confirms (CA10)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_above_limit, LIMIT_10_POLICY)

      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '25')
      await user.click(screen.getByLabelText(/Nome Completo/))
      const dialog = await screen.findByRole('dialog')
      await user.click(
        within(dialog).getByRole('combobox', { name: /usuário master/i })
      )
      await user.click(
        await screen.findByRole('option', { name: 'Maria Gerente' })
      )
      await user.type(
        within(dialog).getByLabelText(/senha/i),
        VALID_MASTER_PASSWORD
      )
      await user.click(
        within(dialog).getByRole('button', { name: 'Confirmar' })
      )
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      await save(user)

      await waitFor(() => expect(reservasService.update).toHaveBeenCalled())
      expect(sent_payload().discount_authorization_token).toBe(
        DISCOUNT_AUTHORIZATION_TOKEN
      )
    })

    it('reopens the modal when the API answers 403 DISCOUNT_LIMIT_EXCEEDED (CA11)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily, UNLIMITED_POLICY)
      vi.mocked(reservasService.update).mockRejectedValue({
        response: {
          status: 403,
          data: {
            code: 'DISCOUNT_LIMIT_EXCEEDED',
            message: 'Acima do limite.',
          },
        },
      })

      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '50')
      await save(user)

      expect(
        await screen.findByRole('combobox', { name: /usuário master/i })
      ).toBeInTheDocument()
    })
  })

  describe('validação (CA12)', () => {
    it('blocks the submit and shows the message for a percentage above 100', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.clear(discount_fields()[1])
      await user.type(discount_fields()[1], '101')
      await save(user)

      expect(
        await screen.findByText('O desconto deve estar entre 0 e 100.')
      ).toBeInTheDocument()
      expect(reservasService.update).not.toHaveBeenCalled()
    })

    it('blocks the submit while a general R$ discount exceeds the gross total', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.click(screen.getByRole('button', { name: 'R$' }))
      await user.clear(screen.getByLabelText('Desconto geral'))
      await user.type(screen.getByLabelText('Desconto geral'), '600.01')
      await save(user)

      expect(
        await screen.findByText('O desconto excede o valor bruto total.')
      ).toBeInTheDocument()
      expect(reservasService.update).not.toHaveBeenCalled()
    })
  })
})
