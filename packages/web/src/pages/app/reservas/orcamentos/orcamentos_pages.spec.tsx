import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { categoriasQuartosService } from '@/api/categorias_quartos.service'
import { orcamentosService } from '@/api/orcamentos.service'
import { parceirosComerciaisService } from '@/api/parceiros_comerciais.service'
import { regimesAlimentacaoService } from '@/api/regimes_alimentacao.service'
import { tarifariosService } from '@/api/tarifarios.service'
import {
  DISCOUNT_AUTHORIZATION_TOKEN,
  VALID_MASTER_PASSWORD,
} from '@/mocks/auth/discount_authorization_handlers'
import { hotel_configuration_handler } from '@/mocks/hotel_configuracao/hotel_configuracao_handlers'
import {
  orcamento_convertido_fixture,
  orcamento_pendente_fixture,
} from '@/mocks/orcamentos/orcamentos_handlers'
import { server } from '@/mocks/server'
import { make_tarifario } from '@/mocks/tarifarios/tarifarios_handlers'
import {
  AuthSessionProvider,
  type DiscountPolicySession,
  LIMIT_10_POLICY,
  MASTER_POLICY,
  UNLIMITED_POLICY,
} from '@/tests/utils/auth_session'
import { EditarOrcamentoPage } from './[id]/editar'
import { OrcamentosPage } from './index'
import { NovoOrcamentoPage } from './novo'

vi.mock('@/api/orcamentos.service', () => ({
  orcamentosService: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/api/parceiros_comerciais.service', () => ({
  parceirosComerciaisService: {
    list: vi.fn(),
  },
}))

vi.mock('@/api/regimes_alimentacao.service', () => ({
  regimesAlimentacaoService: {
    list: vi.fn(),
  },
}))

vi.mock('@/api/categorias_quartos.service', () => ({
  categoriasQuartosService: {
    list: vi.fn(),
  },
}))

vi.mock('@/api/tarifarios.service', () => ({
  tarifariosService: {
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

describe('Orcamentos Admin Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(regimesAlimentacaoService.list).mockResolvedValue({
      data: [
        {
          id: 'reg-1',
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
    })

    vi.mocked(categoriasQuartosService.list).mockResolvedValue({
      data: [
        {
          id: 'cat-1',
          hotel_id: 'hotel-1',
          nome: 'Suíte Luxo',
          status: 'S',
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      ],
      meta: { total: 1, pagina: 1, limite: 10, ultima_pagina: 1 },
    })

    vi.mocked(tarifariosService.list).mockResolvedValue({
      data: [],
      meta: { total: 0, pagina: 1, limite: 10, ultima_pagina: 1 },
    })

    vi.mocked(parceirosComerciaisService.list).mockResolvedValue({
      data: [
        {
          id: 'parc-1',
          hotel_id: 'hotel-1',
          tipo_pessoa: 'PJ',
          razao_social: 'Agência Corporativa Viagens Ltda',
          nome_fantasia: 'Corp Travel',
          documento: '11222333000181',
          status: 'ativo',
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      ],
      meta: { total: 1, pagina: 1, limite: 10, ultima_pagina: 1 },
    })
  })

  it('renders orcamentos list page with columns and action button', async () => {
    vi.mocked(orcamentosService.list).mockResolvedValue({
      data: [
        {
          id: 'orc-1',
          hotel_id: 'hotel-1',
          lead_id: 'lead-1',
          regime_alimentacao_id: 'reg-1',
          categoria_quarto_id: 'cat-1',
          check_in: '2026-12-01',
          check_out: '2026-12-03',
          quantidade_adultos: 2,
          quantidade_criancas: 0,
          quantidade_pets: 0,
          valor_total: '600.00',
          detalhamento_noites: [],
          token_publico: 'tok-123',
          status: 'pendente',
          lead: {
            id: 'lead-1',
            nome: 'Ana Carolina',
            telefone: '11988881111',
            email: 'ana@teste.com',
          },
          regime_alimentacao: {
            id: 'reg-1',
            titulo: 'Café da Manhã',
            cor_pulseira: '#3B82F6',
          },
          categoria_quarto: {
            id: 'cat-1',
            nome: 'Suíte Luxo',
          },
          criado_em: '2026-11-04T12:00:00Z',
          atualizado_em: '2026-11-04T12:00:00Z',
        },
      ],
      meta: { total: 1, pagina: 1, limite: 25, ultima_pagina: 1 },
    })

    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/reservas/orcamentos']}>
          <Routes>
            <Route path="/reservas/orcamentos" element={<OrcamentosPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(
      () => {
        expect(screen.getByText('Orçamentos de Reserva')).toBeInTheDocument()
        expect(screen.getByText('Novo Orçamento')).toBeInTheDocument()
        expect(screen.getByText('Ana Carolina')).toBeInTheDocument()
        expect(screen.getByText('Suíte Luxo')).toBeInTheDocument()
        expect(screen.getByText('Café da Manhã')).toBeInTheDocument()
        expect(screen.getByText('R$ 600,00')).toBeInTheDocument()
      },
      { timeout: 3000 }
    )
  })

  describe('filtro por período de check-in', () => {
    function renderizar_lista(entry = '/reservas/orcamentos') {
      vi.mocked(orcamentosService.list).mockResolvedValue({
        data: [],
        meta: { total: 0, pagina: 1, limite: 50, ultima_pagina: 1 },
      })
      render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={[entry]}>
            <Routes>
              <Route path="/reservas/orcamentos" element={<OrcamentosPage />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      )
    }

    function campos_periodo() {
      return screen.getAllByRole('textbox', { name: /^Check-in( de| até)?$/ })
    }

    afterEach(() => {
      vi.useRealTimers()
    })

    it('consulta o mês atual por padrão', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 10, 23))
      renderizar_lista()

      await screen.findByText('Nenhum orçamento encontrado.')

      expect(orcamentosService.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          check_in_de: '2026-11-01',
          check_in_ate: '2026-11-30',
        })
      )
      expect(campos_periodo()[0]).toHaveValue('01/11/2026')
      expect(campos_periodo()[1]).toHaveValue('30/11/2026')
    })

    it('consulta o período digitado', async () => {
      renderizar_lista(
        '/reservas/orcamentos?check_in_de=2026-12-01&check_in_ate=2026-12-31'
      )
      await screen.findByText('Nenhum orçamento encontrado.')

      const user = userEvent.setup()
      await user.clear(campos_periodo()[0])
      await user.type(campos_periodo()[0], '05122026')

      await waitFor(() => {
        expect(orcamentosService.list).toHaveBeenLastCalledWith(
          expect.objectContaining({
            check_in_de: '2026-12-05',
            check_in_ate: '2026-12-31',
          })
        )
      })
    })
  })

  describe('Mais filtros (status e regime de alimentação)', () => {
    function LocationProbe() {
      const location = useLocation()
      return <output data-testid="location-search">{location.search}</output>
    }

    function renderizar_lista(entry: string) {
      vi.mocked(orcamentosService.list).mockResolvedValue({
        data: [],
        meta: { total: 0, pagina: 1, limite: 50, ultima_pagina: 1 },
      })
      render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={[entry]}>
            <OrcamentosPage />
            <LocationProbe />
          </MemoryRouter>
        </QueryClientProvider>
      )
    }

    function search_atual() {
      return new URLSearchParams(
        screen.getByTestId('location-search').textContent ?? ''
      )
    }

    it('envia status e regime da URL na consulta e mostra o contador', async () => {
      renderizar_lista(
        '/reservas/orcamentos?status=aprovado&regime_alimentacao_id=reg-1&check_in_de=2026-12-01&check_in_ate=2026-12-31'
      )
      await screen.findByText('Nenhum orçamento encontrado.')

      expect(orcamentosService.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: 'aprovado',
          regime_alimentacao_id: 'reg-1',
        })
      )
      expect(
        within(screen.getByTestId('more-filters-trigger')).getByText('2')
      ).toBeInTheDocument()
    })

    it('mostra os campos de status e regime ao abrir o painel', async () => {
      const user = userEvent.setup()
      renderizar_lista(
        '/reservas/orcamentos?check_in_de=2026-12-01&check_in_ate=2026-12-31'
      )
      await screen.findByText('Nenhum orçamento encontrado.')

      await user.click(screen.getByTestId('more-filters-trigger'))

      const painel = await screen.findByTestId('more-filters-content')
      expect(
        within(painel).getByRole('combobox', { name: 'Status do Orçamento' })
      ).toBeInTheDocument()
      expect(
        within(painel).getByRole('combobox', { name: 'Regime de Alimentação' })
      ).toBeInTheDocument()
      expect(
        within(painel).queryByTestId('clear-more-filters')
      ).not.toBeInTheDocument()
    })

    it('"Limpar filtros" remove status e regime e mantém o período', async () => {
      const user = userEvent.setup()
      renderizar_lista(
        '/reservas/orcamentos?status=pendente&regime_alimentacao_id=reg-1&check_in_de=2026-12-01&check_in_ate=2026-12-31'
      )
      await screen.findByText('Nenhum orçamento encontrado.')

      await user.click(screen.getByTestId('more-filters-trigger'))
      await user.click(await screen.findByTestId('clear-more-filters'))

      await waitFor(() => {
        expect(search_atual().has('status')).toBe(false)
      })
      expect(search_atual().has('regime_alimentacao_id')).toBe(false)
      expect(search_atual().get('check_in_de')).toBe('2026-12-01')
      expect(search_atual().get('check_in_ate')).toBe('2026-12-31')
      await waitFor(() => {
        expect(orcamentosService.list).toHaveBeenLastCalledWith(
          expect.objectContaining({
            status: undefined,
            regime_alimentacao_id: undefined,
          })
        )
      })
    })
  })

  it('renders novo orcamento form with sequential steps', async () => {
    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/reservas/orcamentos/novo']}>
          <Routes>
            <Route
              path="/reservas/orcamentos/novo"
              element={<NovoOrcamentoPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Novo Orçamento')).toBeInTheDocument()
      for (const title of [
        'Período e Hóspedes',
        'Parceiro Comercial',
        'Regime de Alimentação',
        'Acomodação',
        'Dados do Lead',
      ]) {
        expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
      }
      expect(screen.queryByText(/Passo/i)).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument()
      expect(
        screen.getByRole('combobox', { name: 'Parceiro Comercial' })
      ).toBeInTheDocument()
      expect(screen.getByText('Data de Check-in *')).toBeInTheDocument()
      expect(screen.getByText('Data de Check-out *')).toBeInTheDocument()
      expect(screen.getByLabelText('Cupom de desconto')).toBeInTheDocument()
    })
  })

  it('renders editar orcamento form with populated values', async () => {
    vi.mocked(orcamentosService.get).mockResolvedValue({
      id: 'orc-1',
      hotel_id: 'hotel-1',
      lead_id: 'lead-1',
      regime_alimentacao_id: 'reg-1',
      categoria_quarto_id: 'cat-1',
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      quantidade_criancas: 1,
      quantidade_pets: 0,
      valor_total: '700.00',
      detalhamento_noites: [
        {
          data: '2026-12-01',
          tarifario_id: 't1',
          tarifario_nome: 'Tarifa A',
          valor_diaria: '350.00',
        },
        {
          data: '2026-12-02',
          tarifario_id: 't1',
          tarifario_nome: 'Tarifa A',
          valor_diaria: '350.00',
        },
      ],
      token_publico: 'tok-xyz',
      status: 'pendente',
      observacoes: 'Quarto andar alto',
      lead: {
        id: 'lead-1',
        nome: 'Marcos Paulo',
        telefone: '11911112222',
        email: 'marcos@teste.com',
      },
      regime_alimentacao: {
        id: 'reg-1',
        titulo: 'Café da Manhã',
        cor_pulseira: '#3B82F6',
      },
      categoria_quarto: {
        id: 'cat-1',
        nome: 'Suíte Luxo',
      },
      criado_em: '2026-11-04T12:00:00Z',
      atualizado_em: '2026-11-04T12:00:00Z',
    })

    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/reservas/orcamentos/orc-1/editar']}>
          <Routes>
            <Route
              path="/reservas/orcamentos/:id/editar"
              element={<EditarOrcamentoPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText('Editar Orçamento - Marcos Paulo')
      ).toBeInTheDocument()
      expect(screen.getByText('Marcos Paulo')).toBeInTheDocument()
      expect(
        screen.getByText('Investimento Total').nextElementSibling
      ).toHaveTextContent('R$ 700,00')
      expect(screen.getByText('Copiar Link')).toBeInTheDocument()
      expect(screen.getByText('Enviar E-mail')).toBeInTheDocument()
      expect(screen.getByText('Enviar WhatsApp')).toBeInTheDocument()
      for (const title of [
        'Período e Hóspedes',
        'Parceiro Comercial',
        'Regime de Alimentação',
        'Acomodação',
        'Dados do Lead',
      ]) {
        expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
      }
      expect(screen.queryByText(/Passo/i)).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument()
    })
  })
  describe('orçamento convertido na edição', () => {
    function renderizar_edicao(id: string) {
      render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={[`/reservas/orcamentos/${id}/editar`]}>
            <Routes>
              <Route
                path="/reservas/orcamentos/:id/editar"
                element={<EditarOrcamentoPage />}
              />
              <Route
                path="/reservas/orcamentos"
                element={<div>Página da lista de orçamentos</div>}
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      )
    }

    it('avisa que orçamentos convertidos não podem ser editados e volta para a lista', async () => {
      const toast_error = vi
        .spyOn(toast, 'error')
        .mockImplementation(() => 'id')
      vi.mocked(orcamentosService.get).mockResolvedValue(
        orcamento_convertido_fixture
      )

      renderizar_edicao(orcamento_convertido_fixture.id)

      expect(
        await screen.findByText('Página da lista de orçamentos')
      ).toBeInTheDocument()
      expect(toast_error).toHaveBeenCalledWith(
        'Orçamentos convertidos não podem ser editados.'
      )
    })

    it('não oferece "Convertido" no seletor de situação do orçamento', async () => {
      vi.mocked(orcamentosService.get).mockResolvedValue(
        orcamento_pendente_fixture
      )
      const user = userEvent.setup()

      renderizar_edicao(orcamento_pendente_fixture.id)
      const campo = (
        await screen.findByText('Situação do Orçamento *')
      ).closest('div') as HTMLElement
      await user.click(within(campo).getByRole('combobox'))

      const opcoes = (await screen.findAllByRole('option')).map(
        o => o.textContent
      )
      expect(opcoes).toEqual(['Pendente', 'Aprovado', 'Cancelado', 'Expirado'])
    })
  })
})

describe('NovoOrcamentoPage - pets, grid de diárias e descontos (spec 042)', () => {
  function mock_catalog() {
    vi.clearAllMocks()
    vi.mocked(regimesAlimentacaoService.list).mockResolvedValue({
      data: [
        {
          id: 'reg-1',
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
    })
    vi.mocked(categoriasQuartosService.list).mockResolvedValue({
      data: [
        {
          id: 'cat-1',
          hotel_id: 'hotel-1',
          nome: 'Suíte Luxo',
          status: 'S',
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      ],
      meta: { total: 1, pagina: 1, limite: 10, ultima_pagina: 1 },
    })
    vi.mocked(parceirosComerciaisService.list).mockResolvedValue({
      data: [],
      meta: { total: 0, pagina: 1, limite: 10, ultima_pagina: 1 },
    })
    vi.mocked(tarifariosService.list).mockResolvedValue({
      data: [
        make_tarifario({
          categoria_quarto_id: 'cat-1',
          categoria_quarto_ids: ['cat-1'],
          regime_alimentacao_id: 'reg-1',
          nome: 'Tarifa Fim de Ano',
          datas: ['2026-12-01', '2026-12-02', '2026-12-03'],
          valor_diaria: '200.00',
        }),
      ],
      meta: { total: 1, pagina: 1, limite: 250, ultima_pagina: 1 },
    })
    vi.mocked(orcamentosService.create).mockResolvedValue({
      id: 'orc-9',
    } as never)
  }

  beforeEach(() => mock_catalog())

  function render_new(policy: DiscountPolicySession = MASTER_POLICY) {
    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionProvider policy={policy}>
          <MemoryRouter initialEntries={['/reservas/orcamentos/novo']}>
            <Routes>
              <Route
                path="/reservas/orcamentos/novo"
                element={<NovoOrcamentoPage />}
              />
              <Route
                path="/reservas/orcamentos/:id/editar"
                element={<p>Orçamento salvo</p>}
              />
            </Routes>
          </MemoryRouter>
        </AuthSessionProvider>
      </QueryClientProvider>
    )
  }

  async function until_suite(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Data de Check-in *'), '01122026')
    await user.type(screen.getByLabelText('Data de Check-out *'), '04122026')
    await user.click(
      await screen.findByRole('button', { name: /Café da Manhã/ })
    )
    await user.click(await screen.findByRole('button', { name: /Suíte Luxo/ }))
    await screen.findByRole('table')
  }

  async function fill_lead_and_save(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('Nome Completo *'), 'Mariana Costa')
    await user.type(
      screen.getByLabelText('Celular / WhatsApp *'),
      '11999998888'
    )
    await user.type(screen.getByLabelText('E-mail *'), 'mariana@exemplo.com')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
  }

  function discount_fields() {
    return screen.getAllByLabelText(/^Desc\. \(%\)/)
  }

  describe('pets e rótulo de crianças', () => {
    it('hides pets by default and while the hotel config loads, with the plain children label', async () => {
      render_new()

      expect(await screen.findByLabelText('Crianças')).toBeInTheDocument()
      expect(screen.queryByLabelText(/pets/i)).toBeNull()
    })

    it('shows pets and the free age label when the hotel config allows', async () => {
      server.use(
        hotel_configuration_handler({
          aceita_pets: true,
          limite_idade_crianca_gratis: 7,
        })
      )
      render_new()

      expect(
        await screen.findByLabelText('Pets (opcional)')
      ).toBeInTheDocument()
      expect(
        screen.getByLabelText('Crianças (grátis até 7 anos)')
      ).toBeInTheDocument()
    })

    it('hides pets and submits quantidade_pets 0 when the hotel does not accept pets', async () => {
      server.use(
        hotel_configuration_handler({
          aceita_pets: false,
          limite_idade_crianca_gratis: 7,
        })
      )
      const user = userEvent.setup()
      render_new()
      await screen.findByLabelText('Crianças (grátis até 7 anos)')
      expect(screen.queryByLabelText(/pets/i)).toBeNull()

      await until_suite(user)
      await fill_lead_and_save(user)

      await screen.findByText('Orçamento salvo')
      expect(orcamentosService.create).toHaveBeenCalledWith(
        expect.objectContaining({ quantidade_pets: 0 })
      )
    })
  })

  describe('grid de diárias', () => {
    it('renders the Diárias grid after the suite list with one row per night', async () => {
      const user = userEvent.setup()
      render_new()

      await until_suite(user)

      const acomodacao = screen.getByRole('heading', {
        name: 'Acomodação',
      })
      const dailyRates = screen.getByRole('heading', { name: 'Diárias' })
      expect(
        acomodacao.compareDocumentPosition(dailyRates) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      const rows = screen.getAllByRole('row').slice(1)
      expect(rows).toHaveLength(3)
      expect(within(rows[0]).getByText('Tarifa Fim de Ano')).toBeInTheDocument()
      expect(within(rows[0]).getAllByText('R$ 200,00')).not.toHaveLength(0)
    })

    it('shows the empty state with the general discount disabled before the suite is chosen', async () => {
      render_new()

      expect(await screen.findByText(/nenhuma diária/i)).toBeInTheDocument()
      expect(screen.getByLabelText('Desconto geral')).toBeDisabled()
    })

    it('moves the coupon field to after the grid', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)

      expect(
        screen
          .getByRole('table')
          .compareDocumentPosition(screen.getByLabelText('Cupom de desconto')) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
    })

    it('recomputes the row net and applies the general percentage to every row', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)

      await user.clear(discount_fields()[1])
      await user.type(discount_fields()[1], '10')
      expect(
        within(screen.getAllByRole('row')[2]).getByText('R$ 180,00')
      ).toBeInTheDocument()

      await user.clear(screen.getByLabelText('Desconto geral'))
      await user.type(screen.getByLabelText('Desconto geral'), '20')
      for (const field of discount_fields()) {
        expect(field).toHaveDisplayValue('20')
      }
    })

    it('submits the per-night discount, the general discount and the coupon', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)

      await user.click(screen.getByRole('button', { name: 'R$' }))
      await user.clear(screen.getByLabelText('Desconto geral'))
      await user.type(screen.getByLabelText('Desconto geral'), '60')
      await user.type(screen.getByLabelText('Cupom de desconto'), 'VERAO10')
      await fill_lead_and_save(user)

      await screen.findByText('Orçamento salvo')
      expect(orcamentosService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          cupom_desconto: 'VERAO10',
          general_discount: { type: 'valor', value: 60 },
        })
      )
    })

    it('submits the per-night percentages', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)

      await user.clear(discount_fields()[1])
      await user.type(discount_fields()[1], '10')
      await fill_lead_and_save(user)

      await screen.findByText('Orçamento salvo')
      expect(orcamentosService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          daily_discounts: expect.arrayContaining([
            { data: '2026-12-02', discount_percentage: 10 },
          ]),
        })
      )
    })

    it('does not submit while a general R$ discount is greater than the gross total', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)

      await user.click(screen.getByRole('button', { name: 'R$' }))
      await user.clear(screen.getByLabelText('Desconto geral'))
      await user.type(screen.getByLabelText('Desconto geral'), '600.01')
      await fill_lead_and_save(user)

      expect(
        await screen.findByText(/excede|maior que o valor bruto/i)
      ).toBeInTheDocument()
      expect(orcamentosService.create).not.toHaveBeenCalled()
    })
  })

  describe('limite de desconto e autorização master', () => {
    it('opens the modal above the limit and submits with the authorization token', async () => {
      const user = userEvent.setup()
      render_new(LIMIT_10_POLICY)
      await until_suite(user)

      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '25')
      await user.click(screen.getByLabelText('Nome Completo *'))
      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByText(/10%/)).toBeInTheDocument()
      expect(within(dialog).getByText(/25%/)).toBeInTheDocument()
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

      await fill_lead_and_save(user)

      await screen.findByText('Orçamento salvo')
      expect(orcamentosService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          discount_authorization_token: DISCOUNT_AUTHORIZATION_TOKEN,
        })
      )
    })

    it('does not open the modal while focus moves between discount inputs', async () => {
      const user = userEvent.setup()
      render_new(LIMIT_10_POLICY)
      await until_suite(user)

      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '25')
      await user.tab()

      expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('reverts the discount to the limit when the modal is cancelled', async () => {
      const user = userEvent.setup()
      render_new(LIMIT_10_POLICY)
      await until_suite(user)
      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '25')
      await user.click(screen.getByLabelText('Nome Completo *'))

      await user.click(await screen.findByRole('button', { name: 'Cancelar' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(discount_fields()[0]).toHaveDisplayValue('10')
    })

    it('reopens the modal when the API answers 403 DISCOUNT_LIMIT_EXCEEDED', async () => {
      vi.mocked(orcamentosService.create).mockRejectedValue({
        response: {
          status: 403,
          data: {
            code: 'DISCOUNT_LIMIT_EXCEEDED',
            message: 'Acima do limite.',
          },
        },
      })
      const user = userEvent.setup()
      render_new(UNLIMITED_POLICY)
      await until_suite(user)
      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '50')

      await fill_lead_and_save(user)

      expect(
        await screen.findByRole('combobox', { name: /usuário master/i })
      ).toBeInTheDocument()
    })

    it.each([
      ['master', MASTER_POLICY],
      ['unlimited-permission', UNLIMITED_POLICY],
    ])('never opens the modal for a %s user', async (_label, policy) => {
      const user = userEvent.setup()
      render_new(policy)
      await until_suite(user)

      await user.clear(discount_fields()[0])
      await user.type(discount_fields()[0], '90')
      await user.click(screen.getByLabelText('Nome Completo *'))

      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
  describe('busca e vínculo de hóspede (RF01, RF04, RF09, CA01, CA03, CA04)', () => {
    async function select_in_dialog(
      user: ReturnType<typeof userEvent.setup>,
      term: string
    ) {
      await user.click(
        screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
      )
      const dialog = await screen.findByRole('dialog', {
        name: /buscar hóspede/i,
      })
      await user.type(
        within(dialog).getByLabelText(/nome, telefone, cpf ou e-mail/i),
        term
      )
      await user.click(
        await within(dialog).findByRole('button', { name: /selecionar/i })
      )
    }

    it('renders the magnifier next to the lead name and opens the search dialog (CA01)', async () => {
      const user = userEvent.setup()
      render_new()

      await user.click(
        screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
      )

      expect(
        await screen.findByRole('dialog', { name: /buscar hóspede/i })
      ).toBeInTheDocument()
    })

    it('fills the lead with the selected guest and shows the indicator (CA03)', async () => {
      const user = userEvent.setup()
      render_new()

      await select_in_dialog(user, 'maria')

      expect(screen.getByLabelText('Nome Completo *')).toHaveValue(
        'Maria Silva'
      )
      expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveValue(
        '(11) 99999-0001'
      )
      expect(screen.getByLabelText('E-mail *')).toHaveValue('maria@example.com')
      expect(
        screen.getByText(/cadastro vinculado: maria silva/i)
      ).toBeInTheDocument()
    })

    it('submits hospede_id together with the lead (RF09, RF10)', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)

      await select_in_dialog(user, 'maria')
      await user.click(screen.getByRole('button', { name: 'Salvar' }))

      await screen.findByText('Orçamento salvo')
      expect(orcamentosService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          hospede_id: 'guest-1',
          lead: {
            nome: 'Maria Silva',
            telefone: '11999990001',
            email: 'maria@example.com',
          },
        })
      )
    })

    it('submits without hospede_id when no guest is linked (CA13)', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)

      await fill_lead_and_save(user)

      await screen.findByText('Orçamento salvo')
      const payload = vi.mocked(orcamentosService.create).mock.calls[0][0]
      expect(payload.hospede_id ?? null).toBeNull()
    })

    it('submits without hospede_id after "Desvincular" (CA03)', async () => {
      const user = userEvent.setup()
      render_new()
      await until_suite(user)
      await select_in_dialog(user, 'maria')

      await user.click(screen.getByRole('button', { name: /desvincular/i }))
      await user.click(screen.getByRole('button', { name: 'Salvar' }))

      await screen.findByText('Orçamento salvo')
      const payload = vi.mocked(orcamentosService.create).mock.calls[0][0]
      expect(payload.hospede_id ?? null).toBeNull()
    })

    it('autofills and links when the 11-digit phone of a single guest is typed (CA04)', async () => {
      const user = userEvent.setup()
      render_new()

      await user.type(
        screen.getByLabelText('Celular / WhatsApp *'),
        '11999990001'
      )

      expect(
        await screen.findByText(/cadastro vinculado: maria silva/i)
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Nome Completo *')).toHaveValue(
        'Maria Silva'
      )
      expect(screen.getByLabelText('E-mail *')).toHaveValue('maria@example.com')
    })

    it('shows the info toast and fills nothing for a phone shared by 2+ guests (CA05)', async () => {
      const info = vi.spyOn(toast, 'info').mockImplementation(() => 'id')
      const user = userEvent.setup()
      render_new()

      await user.type(
        screen.getByLabelText('Celular / WhatsApp *'),
        '11955554444'
      )

      await waitFor(() =>
        expect(info).toHaveBeenCalledWith(
          'Mais de um hóspede com este contato. Use a busca para escolher.'
        )
      )
      expect(screen.getByLabelText('Nome Completo *')).toHaveValue('')
      expect(screen.queryByText(/cadastro vinculado/i)).not.toBeInTheDocument()
    })
  })
})

describe('EditarOrcamentoPage - grid de diárias e descontos (edição)', () => {
  const night = (
    data: string,
    discount_percentage: number,
    net_value: string,
    gross_value = '200.00'
  ) => ({
    data,
    tarifario_id: 't-1',
    tarifario_nome: 'Tarifa Fim de Ano',
    valor_diaria: net_value,
    gross_value,
    discount_percentage,
    net_value,
  })

  // 3 nights x 200,00 with 10% on the 2nd night: bruto 600,00, desconto 20,00.
  const saved_daily = {
    ...orcamento_pendente_fixture,
    id: 'orc-edit',
    categoria_quarto_id: 'cat-1',
    regime_alimentacao_id: 'reg-1',
    check_in: '2026-12-01',
    check_out: '2026-12-04',
    cupom_desconto: 'PROMO10',
    gross_total: '600.00',
    discount_total: '20.00',
    discount_type: null,
    discount_value: null,
    discount_authorized_by_id: null,
    valor_total: '580.00',
    detalhamento_noites: [
      night('2026-12-01', 0, '200.00'),
      night('2026-12-02', 10, '180.00'),
      night('2026-12-03', 0, '200.00'),
    ],
  }

  // General R$ 100,00 (distributed): bruto 600,00, desconto 100,00.
  const saved_general_value = {
    ...saved_daily,
    discount_total: '100.00',
    discount_type: 'valor' as const,
    discount_value: 100,
    discount_authorized_by_id: 'master-1',
    valor_total: '500.00',
    detalhamento_noites: [
      night('2026-12-01', 16.67, '166.67'),
      night('2026-12-02', 16.67, '166.67'),
      night('2026-12-03', 16.66, '166.66'),
    ],
  }

  // 15% saved on the 2nd night (above a 10% user limit), authorized by a master.
  const saved_above_limit = {
    ...saved_daily,
    discount_total: '30.00',
    discount_authorized_by_id: 'master-1',
    valor_total: '570.00',
    detalhamento_noites: [
      night('2026-12-01', 0, '200.00'),
      night('2026-12-02', 15, '170.00'),
      night('2026-12-03', 0, '200.00'),
    ],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(regimesAlimentacaoService.list).mockResolvedValue({
      data: [
        {
          id: 'reg-1',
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
    })
    vi.mocked(categoriasQuartosService.list).mockResolvedValue({
      data: [
        {
          id: 'cat-1',
          hotel_id: 'hotel-1',
          nome: 'Suíte Luxo',
          status: 'S',
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
        {
          id: 'cat-2',
          hotel_id: 'hotel-1',
          nome: 'Suíte Standard',
          status: 'S',
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      ],
      meta: { total: 2, pagina: 1, limite: 10, ultima_pagina: 1 },
    })
    vi.mocked(parceirosComerciaisService.list).mockResolvedValue({
      data: [],
      meta: { total: 0, pagina: 1, limite: 10, ultima_pagina: 1 },
    })
    const datas = ['2026-12-01', '2026-12-02', '2026-12-03']
    vi.mocked(tarifariosService.list).mockResolvedValue({
      data: [
        make_tarifario({
          categoria_quarto_id: 'cat-1',
          categoria_quarto_ids: ['cat-1'],
          regime_alimentacao_id: 'reg-1',
          nome: 'Tarifa Fim de Ano',
          datas,
          valor_diaria: '200.00',
        }),
        make_tarifario({
          categoria_quarto_id: 'cat-2',
          categoria_quarto_ids: ['cat-2'],
          regime_alimentacao_id: 'reg-1',
          nome: 'Tarifa Standard',
          datas,
          valor_diaria: '150.00',
        }),
      ],
      meta: { total: 2, pagina: 1, limite: 250, ultima_pagina: 1 },
    })
  })

  async function render_edit(
    saved: typeof saved_daily,
    policy: DiscountPolicySession = MASTER_POLICY
  ) {
    vi.mocked(orcamentosService.get).mockResolvedValue(saved as never)
    vi.mocked(orcamentosService.update).mockResolvedValue(saved as never)
    render(
      <QueryClientProvider client={createQueryClient()}>
        <AuthSessionProvider policy={policy}>
          <MemoryRouter
            initialEntries={[`/reservas/orcamentos/${saved.id}/editar`]}
          >
            <Routes>
              <Route
                path="/reservas/orcamentos/:id/editar"
                element={<EditarOrcamentoPage />}
              />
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
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
  }

  function sent_payload() {
    expect(orcamentosService.update).toHaveBeenCalledTimes(1)
    return vi.mocked(orcamentosService.update).mock.calls[0][1] as Record<
      string,
      unknown
    >
  }

  describe('prefill (CA01, CA02, RF10)', () => {
    it('shows the saved gross, percentage and net per night and the net total', async () => {
      await render_edit(saved_daily)

      expect(discount_fields().map(f => (f as HTMLInputElement).value)).toEqual(
        ['0', '10', '0']
      )
      expect(screen.getByText(/180,00/)).toBeInTheDocument()
      expect(screen.getAllByText(/200,00/).length).toBeGreaterThanOrEqual(2)
      expect(screen.getByText(/Total líquido/).textContent).toContain('580,00')
    })

    it('shows the saved R$ general discount with its type and the saved percentages', async () => {
      await render_edit(saved_general_value)

      expect(screen.getByLabelText('Desconto geral')).toHaveDisplayValue('100')
      expect(discount_fields().map(f => (f as HTMLInputElement).value)).toEqual(
        ['16.67', '16.67', '16.66']
      )
      expect(screen.getByText(/Total líquido/).textContent).toContain('500,00')
    })

    it('shows the saved coupon in a single coupon field (no duplicate)', async () => {
      await render_edit(saved_daily)

      const fields = screen.getAllByLabelText(/cupom de desconto/i)
      expect(fields).toHaveLength(1)
      expect(fields[0]).toHaveDisplayValue('PROMO10')
    })

    it('replaces the read-only nights list by the grid', async () => {
      await render_edit(saved_daily)

      expect(
        screen.getByRole('heading', { name: 'Diárias' })
      ).toBeInTheDocument()
      expect(screen.getAllByRole('table')).toHaveLength(1)
    })
  })

  describe('payload do PUT (CA04-CA08)', () => {
    it('does not send discounts when the user only changes the lead name (CA04)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.clear(screen.getByLabelText(/Nome Completo/))
      await user.type(screen.getByLabelText(/Nome Completo/), 'Renata Souza')
      await save(user)

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
      const payload = sent_payload()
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

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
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

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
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

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
      const payload = sent_payload()
      expect(payload.daily_discounts).toEqual([])
      expect(payload.general_discount).toBeNull()
    })

    it('recalculates the gross and zeroes the discounts when the suite changes (CA08)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily)

      await user.click(
        await screen.findByRole('button', { name: /Suíte Standard/ })
      )

      await waitFor(() =>
        expect(screen.getAllByText(/150,00/).length).toBeGreaterThanOrEqual(3)
      )
      expect(discount_fields().map(f => (f as HTMLInputElement).value)).toEqual(
        ['0', '0', '0']
      )
      await save(user)
      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
      const payload = sent_payload()
      expect(payload.categoria_quarto_id).toBe('cat-2')
      expect(payload).not.toHaveProperty('daily_discounts')
      expect(payload).not.toHaveProperty('general_discount')
    })
  })

  describe('limite de desconto (CA09-CA11)', () => {
    it('does not open the modal when leaving the grid without changes and saves without discounts (CA09)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_above_limit, LIMIT_10_POLICY)

      await user.click(discount_fields()[1])
      await user.click(screen.getByLabelText(/Nome Completo/))

      expect(screen.queryByRole('dialog')).toBeNull()
      await save(user)
      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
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
      expect(within(dialog).getByText(/10%/)).toBeInTheDocument()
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

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
      expect(sent_payload().discount_authorization_token).toBe(
        DISCOUNT_AUTHORIZATION_TOKEN
      )
    })

    it('reopens the modal when the API answers 403 DISCOUNT_LIMIT_EXCEEDED (CA11)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_daily, UNLIMITED_POLICY)
      vi.mocked(orcamentosService.update).mockRejectedValue({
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

  describe('vínculo de hóspede (RF09, CA03, CA06, CA13)', () => {
    const saved_linked = {
      ...saved_daily,
      lead: {
        id: 'lead-maria',
        nome: 'Maria Silva',
        telefone: '11999990001',
        email: 'maria@example.com',
      },
      hospede_id: 'guest-1',
      hospede: { id: 'guest-1', nome_completo: 'Maria Silva' },
    }

    it('shows the linked guest indicator on load without calling the lookup (CA06)', async () => {
      const lookups: string[] = []
      server.events.on('request:start', ({ request }) => {
        if (request.url.includes('/guests/lookup')) lookups.push(request.url)
      })
      try {
        await render_edit(saved_linked as typeof saved_daily)

        expect(
          screen.getByText(/cadastro vinculado: maria silva/i)
        ).toBeInTheDocument()
        expect(
          screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
        ).toBeInTheDocument()
        expect(lookups).toEqual([])
      } finally {
        server.events.removeAllListeners('request:start')
      }
    })

    it('shows no indicator for a quote without hospede_id (CA13)', async () => {
      await render_edit({
        ...saved_daily,
        hospede_id: null,
        hospede: null,
      } as typeof saved_daily)

      expect(screen.queryByText(/cadastro vinculado/i)).not.toBeInTheDocument()
    })

    it('sends hospede_id null after "Desvincular" (CA03)', async () => {
      const user = userEvent.setup()
      await render_edit(saved_linked as typeof saved_daily)

      await user.click(screen.getByRole('button', { name: /desvincular/i }))
      await save(user)

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
      expect(sent_payload()).toHaveProperty('hospede_id', null)
    })

    it('keeps the link when saving other changes', async () => {
      const user = userEvent.setup()
      await render_edit(saved_linked as typeof saved_daily)

      await user.type(screen.getByLabelText('Cupom de desconto'), 'X')
      await save(user)

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
      expect([undefined, 'guest-1']).toContain(sent_payload().hospede_id)
    })

    it('sends the new hospede_id after selecting another guest', async () => {
      const user = userEvent.setup()
      await render_edit(saved_linked as typeof saved_daily)

      await user.click(
        screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
      )
      const dialog = await screen.findByRole('dialog', {
        name: /buscar hóspede/i,
      })
      await user.type(
        within(dialog).getByLabelText(/nome, telefone, cpf ou e-mail/i),
        'joão'
      )
      await user.click(
        await within(dialog).findByRole('button', { name: /selecionar/i })
      )
      await save(user)

      await waitFor(() => expect(orcamentosService.update).toHaveBeenCalled())
      expect(sent_payload()).toMatchObject({
        hospede_id: 'guest-2',
        lead: expect.objectContaining({ nome: 'João Souza' }),
      })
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
      expect(orcamentosService.update).not.toHaveBeenCalled()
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
      expect(orcamentosService.update).not.toHaveBeenCalled()
    })
  })
})
