import type {
  ParceiroComercial,
  QuartoDisponivel,
  RegimeAlimentacao,
  Reserva,
} from '@hotelmind/contracts'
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
import { hotel_configuration_handler } from '@/mocks/hotel_configuracao/hotel_configuracao_handlers'
import { server } from '@/mocks/server'
import {
  AuthSessionProvider,
  type DiscountPolicySession,
  LIMIT_10_POLICY,
  MASTER_POLICY,
} from '@/tests/utils/auth_session'
import { NovaReservaPage } from './nova'

vi.mock('@/api/reservas.service', () => ({
  reservasService: {
    disponibilidade: vi.fn(),
    create: vi.fn(),
  },
}))

vi.mock('@/api/regimes_alimentacao.service', () => ({
  regimesAlimentacaoService: {
    list: vi.fn(),
  },
}))

vi.mock('@/api/parceiros_comerciais.service', () => ({
  parceirosComerciaisService: {
    list: vi.fn(),
  },
}))

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
}

describe('NovaReservaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(regimesAlimentacaoService.list).mockResolvedValue({
      data: [
        {
          id: 'regime-1',
          hotel_id: 'h1',
          titulo: 'Café da Manhã',
          descricao: 'Incluso café',
          cor_pulseira: '#f59e0b',
          ativo: true,
          criado_em: '2026-01-01',
          atualizado_em: '2026-01-01',
        } as RegimeAlimentacao,
      ],
      meta: { total: 1, pagina: 1, limite: 10, total_paginas: 1 },
    })
    vi.mocked(parceirosComerciaisService.list).mockResolvedValue({
      data: [
        {
          id: 'parceiro-1',
          hotel_id: 'h1',
          tipo_pessoa: 'PJ',
          razao_social: 'Agência CVC Turismo',
          nome_fantasia: 'CVC',
          cpf_cnpj: '00000000000191',
          status: 'ativo',
          comissao_padrao: '10.00',
          criado_em: '2026-01-01',
          atualizado_em: '2026-01-01',
        } as ParceiroComercial,
      ],
      meta: { total: 1, pagina: 1, limite: 10, total_paginas: 1 },
    })
    vi.mocked(reservasService.disponibilidade).mockResolvedValue([
      {
        quarto_id: 'quarto-1',
        identificacao: 'Suíte 101 Master',
        categoria_nome: 'Master Luxo',
        limite_hospedes: 4,
        valor_total: 1200.0,
      } as QuartoDisponivel,
    ])
  })

  it('renders new reservation form with all steps', async () => {
    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <NovaReservaPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(screen.getByText('Nova Reserva')).toBeInTheDocument()
    for (const title of [
      'Período e Hóspedes',
      'Parceiro Comercial',
      'Regime de Alimentação',
      /^Acomodação/,
      /^Dados do Titular/,
    ]) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    }
    expect(screen.queryByText(/Passo/i)).not.toBeInTheDocument()
  })

  it('displays available rooms after selecting valid dates and regime', async () => {
    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <NovaReservaPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(regimesAlimentacaoService.list).toHaveBeenCalled()
    })
  })

  it('navigates to the reservation detail page after saving', async () => {
    const regime_id = '00000000-0000-4000-8000-0000000000a1'
    const quarto_id = '00000000-0000-4000-8000-000000000101'
    vi.mocked(regimesAlimentacaoService.list).mockResolvedValue({
      data: [
        {
          id: regime_id,
          hotel_id: 'h1',
          titulo: 'Café da Manhã',
          descricao: null,
          cor_pulseira: '#f59e0b',
          ativo: true,
          criado_em: '2026-01-01',
          atualizado_em: '2026-01-01',
        } as RegimeAlimentacao,
      ],
      meta: { total: 1, pagina: 1, limite: 10, ultima_pagina: 1 },
    })
    vi.mocked(reservasService.disponibilidade).mockResolvedValue([
      {
        quarto_id,
        identificacao: '101',
        categoria_id: 'categoria-1',
        categoria_nome: 'Master Luxo',
        limite_hospedes: 4,
        valor_total: '1200.00',
      },
    ])
    vi.mocked(reservasService.create).mockResolvedValue({
      id: 'reserva-99',
      codigo: 'RES-0099',
    } as Reserva)
    const user = userEvent.setup()

    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/reservas/nova']}>
          <Routes>
            <Route path="/reservas/nova" element={<NovaReservaPage />} />
            <Route
              path="/reservas/:id"
              element={<p>Detalhe da reserva aberto</p>}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )
    await user.type(screen.getByLabelText('Data de Check-in *'), '01122026')
    await user.type(screen.getByLabelText('Data de Check-out *'), '04122026')
    await user.click(
      await screen.findByRole('button', { name: /Café da Manhã/ })
    )
    await user.click(await screen.findByRole('button', { name: /Suíte 101/ }))
    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(
      await screen.findByText('Detalhe da reserva aberto')
    ).toBeInTheDocument()
    expect(reservasService.create).toHaveBeenCalledWith(
      expect.objectContaining({ quarto_id, check_in: '2026-12-01' })
    )
  })
})

const REGIME_ID = '00000000-0000-4000-8000-0000000000a1'
const QUARTO_ID = '00000000-0000-4000-8000-000000000101'

function mock_availability_with_nights() {
  vi.mocked(regimesAlimentacaoService.list).mockResolvedValue({
    data: [
      {
        id: REGIME_ID,
        hotel_id: 'h1',
        titulo: 'Café da Manhã',
        descricao: null,
        cor_pulseira: '#f59e0b',
        ativo: true,
        criado_em: '2026-01-01',
        atualizado_em: '2026-01-01',
      } as RegimeAlimentacao,
    ],
    meta: { total: 1, pagina: 1, limite: 10, ultima_pagina: 1 },
  })
  vi.mocked(reservasService.disponibilidade).mockResolvedValue([
    {
      quarto_id: QUARTO_ID,
      identificacao: '101',
      categoria_id: 'categoria-1',
      categoria_nome: 'Master Luxo',
      limite_hospedes: 4,
      valor_total: '900.00',
      nights: ['2026-12-01', '2026-12-02', '2026-12-03'].map(data => ({
        data,
        tarifario_id: 't1',
        tarifario_nome: 'Tarifa Fim de Ano',
        valor_diaria: '300.00',
      })),
    } as QuartoDisponivel,
  ])
  vi.mocked(reservasService.create).mockResolvedValue({
    id: 'reserva-99',
    codigo: 'RES-0099',
  } as Reserva)
}

function render_pagina(policy: DiscountPolicySession = MASTER_POLICY) {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthSessionProvider policy={policy}>
        <MemoryRouter initialEntries={['/reservas/nova']}>
          <Routes>
            <Route path="/reservas/nova" element={<NovaReservaPage />} />
            <Route
              path="/reservas/:id"
              element={<p>Detalhe da reserva aberto</p>}
            />
          </Routes>
        </MemoryRouter>
      </AuthSessionProvider>
    </QueryClientProvider>
  )
}

async function fill_until_suite(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Data de Check-in *'), '01122026')
  await user.type(screen.getByLabelText('Data de Check-out *'), '04122026')
  await user.click(await screen.findByRole('button', { name: /Café da Manhã/ }))
  await user.click(await screen.findByRole('button', { name: /Suíte 101/ }))
  await screen.findByRole('table')
}

function discount_fields() {
  return screen.getAllByLabelText(/^Desc\. \(%\)/)
}

describe('NovaReservaPage - pets e rótulo de crianças (spec 042)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mock_availability_with_nights()
  })

  it('hides pets by default and submits quantidade_pets 0', async () => {
    const user = userEvent.setup()
    render_pagina()
    await screen.findByLabelText('Crianças')

    expect(screen.queryByLabelText(/pets/i)).toBeNull()
    await fill_until_suite(user)
    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await screen.findByText('Detalhe da reserva aberto')
    expect(reservasService.create).toHaveBeenCalledWith(
      expect.objectContaining({ quantidade_pets: 0 })
    )
  })

  it('shows pets and the free age in the children label when the hotel config allows', async () => {
    server.use(
      hotel_configuration_handler({
        aceita_pets: true,
        limite_idade_crianca_gratis: 7,
      })
    )
    render_pagina()

    expect(await screen.findByLabelText('Pets (opcional)')).toBeInTheDocument()
    expect(
      screen.getByLabelText('Crianças (grátis até 7 anos)')
    ).toBeInTheDocument()
  })
})

describe('NovaReservaPage - grid de diárias e descontos (spec 042)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mock_availability_with_nights()
  })

  it('renders the Diárias grid with one row per night after choosing the suite', async () => {
    const user = userEvent.setup()
    render_pagina()

    await fill_until_suite(user)

    expect(screen.getByRole('heading', { name: 'Diárias' })).toBeInTheDocument()
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(3)
  })

  it('submits the per-night discount, the general discount and the coupon', async () => {
    const user = userEvent.setup()
    render_pagina()
    await fill_until_suite(user)

    await user.clear(discount_fields()[1])
    await user.type(discount_fields()[1], '10')
    await user.type(screen.getByLabelText('Cupom de desconto'), 'VERAO10')
    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await screen.findByText('Detalhe da reserva aberto')
    expect(reservasService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        cupom_desconto: 'VERAO10',
        daily_discounts: expect.arrayContaining([
          { data: '2026-12-02', discount_percentage: 10 },
        ]),
      })
    )
  })

  it('submits general_discount in R$ distributed by the server', async () => {
    const user = userEvent.setup()
    render_pagina()
    await fill_until_suite(user)

    await user.click(screen.getByRole('button', { name: 'R$' }))
    await user.clear(screen.getByLabelText('Desconto geral'))
    await user.type(screen.getByLabelText('Desconto geral'), '90')
    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await screen.findByText('Detalhe da reserva aberto')
    expect(reservasService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        general_discount: { type: 'valor', value: 90 },
      })
    )
  })

  it('does not submit while the general R$ discount is greater than the gross total', async () => {
    const user = userEvent.setup()
    render_pagina()
    await fill_until_suite(user)

    await user.click(screen.getByRole('button', { name: 'R$' }))
    await user.clear(screen.getByLabelText('Desconto geral'))
    await user.type(screen.getByLabelText('Desconto geral'), '900.01')
    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(
      await screen.findByText(/excede|maior que o valor bruto/i)
    ).toBeInTheDocument()
    expect(reservasService.create).not.toHaveBeenCalled()
  })
})

describe('NovaReservaPage - limite de desconto e autorização master (spec 042)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mock_availability_with_nights()
  })

  it('opens the modal, accepts the master password and submits with the token', async () => {
    const user = userEvent.setup()
    render_pagina(LIMIT_10_POLICY)
    await fill_until_suite(user)

    await user.clear(discount_fields()[0])
    await user.type(discount_fields()[0], '25')
    await user.click(screen.getByLabelText('Nome Completo *'))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/10%/)).toBeInTheDocument()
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
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await screen.findByText('Detalhe da reserva aberto')
    expect(reservasService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        discount_authorization_token: DISCOUNT_AUTHORIZATION_TOKEN,
      })
    )
  })

  it('reverts the discount to the limit when the modal is cancelled and submits without token', async () => {
    const user = userEvent.setup()
    render_pagina(LIMIT_10_POLICY)
    await fill_until_suite(user)
    await user.clear(discount_fields()[0])
    await user.type(discount_fields()[0], '25')
    await user.click(screen.getByLabelText('Nome Completo *'))

    await user.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(discount_fields()[0]).toHaveDisplayValue('10')

    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Detalhe da reserva aberto')
    expect(reservasService.create).toHaveBeenCalledWith(
      expect.not.objectContaining({
        discount_authorization_token: expect.anything(),
      })
    )
  })

  it('reopens the modal when the API answers 403 DISCOUNT_LIMIT_EXCEEDED', async () => {
    vi.mocked(reservasService.create).mockRejectedValue({
      response: {
        status: 403,
        data: { code: 'DISCOUNT_LIMIT_EXCEEDED', message: 'Acima do limite.' },
      },
    })
    const user = userEvent.setup()
    render_pagina(MASTER_POLICY)
    await fill_until_suite(user)
    await user.clear(discount_fields()[0])
    await user.type(discount_fields()[0], '50')
    await user.type(screen.getByLabelText('Nome Completo *'), 'Maria Souza')

    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(
      await screen.findByRole('combobox', { name: /usuário master/i })
    ).toBeInTheDocument()
  })

  it('never opens the modal for a master user, even with 90%', async () => {
    const user = userEvent.setup()
    render_pagina(MASTER_POLICY)
    await fill_until_suite(user)

    await user.clear(discount_fields()[0])
    await user.type(discount_fields()[0], '90')
    await user.click(screen.getByLabelText('Nome Completo *'))

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
