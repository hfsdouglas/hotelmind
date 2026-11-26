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
        'Acomodação (Suítes Disponíveis pelo Tarifário)',
        'Dados do Primeiro Contato (Lead)',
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
      expect(screen.getByText('R$ 700,00')).toBeInTheDocument()
      expect(screen.getByText('Copiar Link')).toBeInTheDocument()
      expect(screen.getByText('Enviar E-mail')).toBeInTheDocument()
      expect(screen.getByText('Enviar WhatsApp')).toBeInTheDocument()
      for (const title of [
        'Período e Hóspedes',
        'Parceiro Comercial',
        'Regime de Alimentação',
        'Acomodação (Suítes Disponíveis pelo Tarifário)',
        'Dados do Primeiro Contato (Lead)',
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
        name: 'Acomodação (Suítes Disponíveis pelo Tarifário)',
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
})
