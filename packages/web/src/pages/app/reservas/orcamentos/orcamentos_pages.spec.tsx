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
  orcamento_convertido_fixture,
  orcamento_pendente_fixture,
} from '@/mocks/orcamentos/orcamentos_handlers'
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
      expect(screen.getByText('Cupom de Desconto')).toBeInTheDocument()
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
