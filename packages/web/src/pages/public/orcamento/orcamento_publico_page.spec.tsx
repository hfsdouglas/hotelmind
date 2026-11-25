import type {
  HotelTemaPublico,
  OrcamentoPublicoVisualizacao,
} from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { orcamentosService } from '@/api/orcamentos.service'
import { VisualizarOrcamentoPublicoPage } from './index'

vi.mock('@/api/orcamentos.service', () => ({
  orcamentosService: {
    getPublico: vi.fn(),
  },
}))

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
}

describe('VisualizarOrcamentoPublicoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders public budget details in mobile-first layout', async () => {
    vi.mocked(orcamentosService.getPublico).mockResolvedValue({
      token_publico: 'tok-abc',
      hotel_nome: 'Hotel Fazenda Paraíso',
      hotel_telefone: '11999998888',
      check_in: '2026-12-20',
      check_out: '2026-12-22',
      total_noites: 2,
      quantidade_adultos: 2,
      quantidade_criancas: 1,
      quantidade_pets: 1,
      regime_alimentacao: {
        nome: 'Pensão Completa',
        cor: '#10B981',
        descricao: 'Café, almoço e jantar inclusos',
      },
      categoria_quarto: {
        nome: 'Chalé Família',
      },
      lead_nome: 'Renata Vasconcellos',
      detalhamento_noites: [
        {
          data: '2026-12-20',
          tarifario_id: 't1',
          tarifario_nome: 'Tarifa Fim de Ano',
          valor_diaria: '500.00',
        },
        {
          data: '2026-12-21',
          tarifario_id: 't1',
          tarifario_nome: 'Tarifa Fim de Ano',
          valor_diaria: '500.00',
        },
      ],
      valor_total: '1000.00',
      status: 'pendente',
      criado_em: '2026-11-04T12:00:00Z',
      tema: null,
    })

    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/orcamento/tok-abc']}>
          <Routes>
            <Route
              path="/orcamento/:token"
              element={<VisualizarOrcamentoPublicoPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Olá, Renata Vasconcellos!')).toBeInTheDocument()
      expect(
        screen.getAllByText('Hotel Fazenda Paraíso').length
      ).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('Chalé Família')).toBeInTheDocument()
      expect(screen.getByText('Pensão Completa')).toBeInTheDocument()
      expect(screen.getByText('2 Adultos')).toBeInTheDocument()
      expect(screen.getByText('1 Criança')).toBeInTheDocument()
      expect(screen.getByText('1 Pet')).toBeInTheDocument()
      expect(screen.getAllByText('R$ 1.000,00').length).toBeGreaterThan(0)
    })
  })

  it('opens modal when lead clicks on Reservar Agora button', async () => {
    vi.mocked(orcamentosService.getPublico).mockResolvedValue({
      token_publico: 'tok-abc',
      hotel_nome: 'Hotel Fazenda Paraíso',
      hotel_telefone: '11999998888',
      check_in: '2026-12-20',
      check_out: '2026-12-22',
      total_noites: 2,
      quantidade_adultos: 2,
      quantidade_criancas: 0,
      quantidade_pets: 0,
      regime_alimentacao: {
        nome: 'Café da Manhã',
        cor: '#3B82F6',
      },
      categoria_quarto: {
        nome: 'Standard',
      },
      lead_nome: 'Lucas',
      detalhamento_noites: [],
      valor_total: '500.00',
      status: 'pendente',
      criado_em: '2026-11-04T12:00:00Z',
      tema: null,
    })

    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/orcamento/tok-abc']}>
          <Routes>
            <Route
              path="/orcamento/:token"
              element={<VisualizarOrcamentoPublicoPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Reservar Agora')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByText('Reservar Agora'))

    await waitFor(() => {
      expect(screen.getByText('Reserva Direta em Breve!')).toBeInTheDocument()
      expect(screen.getByText('Falar no WhatsApp')).toBeInTheDocument()
    })
  })
  it('shows "Orçamento aprovado" and hides Reservar Agora for an approved (converted) quote', async () => {
    vi.mocked(orcamentosService.getPublico).mockResolvedValue({
      token_publico: 'tok-convertido',
      hotel_nome: 'Hotel Fazenda Paraíso',
      hotel_telefone: '11999998888',
      check_in: '2026-12-20',
      check_out: '2026-12-22',
      total_noites: 2,
      quantidade_adultos: 2,
      quantidade_criancas: 0,
      quantidade_pets: 0,
      regime_alimentacao: { nome: 'Café da Manhã', cor: '#3B82F6' },
      categoria_quarto: { nome: 'Standard' },
      lead_nome: 'Lucas',
      detalhamento_noites: [],
      valor_total: '500.00',
      status: 'aprovado',
      criado_em: '2026-11-04T12:00:00Z',
      tema: null,
    })

    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/orcamento/tok-convertido']}>
          <Routes>
            <Route
              path="/orcamento/:token"
              element={<VisualizarOrcamentoPublicoPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(await screen.findByText('Orçamento aprovado')).toBeInTheDocument()
    expect(screen.queryByText('Reservar Agora')).not.toBeInTheDocument()
  })

  describe('tema do hotel', () => {
    const TEMA: HotelTemaPublico = {
      logo_principal: 'data:image/png;base64,AAAA',
      cor_primaria: '#7c3aed',
      cor_secundaria: '#64748b',
      cor_fundo: '#fff7ed',
      cor_superficie: '#ffffff',
      cor_texto_principal: '#0f172a',
      cor_texto_secundario: '#475569',
      cor_destaque: '#f59e0b',
    }

    function make_orcamento(
      overrides: Partial<OrcamentoPublicoVisualizacao> = {}
    ): OrcamentoPublicoVisualizacao {
      return {
        token_publico: 'tok-tema',
        hotel_nome: 'Hotel Fazenda Paraíso',
        hotel_telefone: '11999998888',
        check_in: '2026-12-20',
        check_out: '2026-12-22',
        total_noites: 2,
        quantidade_adultos: 2,
        quantidade_criancas: 0,
        quantidade_pets: 0,
        regime_alimentacao: { nome: 'Café da Manhã', cor: '#3B82F6' },
        categoria_quarto: { nome: 'Standard' },
        lead_nome: 'Lucas',
        detalhamento_noites: [],
        valor_total: '500.00',
        status: 'pendente',
        criado_em: '2026-11-04T12:00:00Z',
        tema: null,
        ...overrides,
      }
    }

    function render_pagina() {
      return render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={['/orcamento/tok-tema']}>
            <Routes>
              <Route
                path="/orcamento/:token"
                element={<VisualizarOrcamentoPublicoPage />}
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      )
    }

    async function render_pronta(
      overrides: Partial<OrcamentoPublicoVisualizacao>
    ) {
      vi.mocked(orcamentosService.getPublico).mockResolvedValue(
        make_orcamento(overrides)
      )
      render_pagina()
      await screen.findByText('Olá, Lucas!')
      return screen.getByTestId('orcamento-publico')
    }

    // US1
    it('applies the hotel palette as scoped CSS variables on the page wrapper', async () => {
      const raiz = await render_pronta({ tema: TEMA })

      expect(raiz.style.getPropertyValue('--primary')).toBe('#7c3aed')
      expect(raiz.style.getPropertyValue('--orcamento-fundo')).toBe('#fff7ed')
    })

    it('picks a readable foreground on the primary color', async () => {
      const raiz = await render_pronta({ tema: TEMA })

      expect(raiz.style.getPropertyValue('--primary-foreground')).toBe(
        '#ffffff'
      )
      const botao = screen.getByRole('button', { name: /Reservar Agora/ })
      expect(botao).not.toHaveClass('text-white')
    })

    it('does not touch document.documentElement or the global theme', async () => {
      const classes_antes = document.documentElement.className
      const style_antes = document.documentElement.getAttribute('style')

      await render_pronta({ tema: TEMA })

      expect(document.documentElement.style.getPropertyValue('--primary')).toBe(
        ''
      )
      expect(
        document.documentElement.style.getPropertyValue('--orcamento-fundo')
      ).toBe('')
      expect(document.documentElement.className).toBe(classes_antes)
      expect(document.documentElement.getAttribute('style')).toBe(style_antes)
    })

    // US2
    it('shows the hotel logo in header and footer with the hotel name as alt', async () => {
      await render_pronta({
        tema: TEMA,
        hotel_nome_fantasia: 'Fazenda Paraíso Resort',
      })

      const logos = screen.getAllByRole('img', {
        name: 'Fazenda Paraíso Resort',
      })
      expect(logos).toHaveLength(2)
      for (const logo of logos) {
        expect(logo).toHaveAttribute('src', TEMA.logo_principal)
      }
      expect(screen.queryByTestId('marca-hotel-icone-padrao')).toBeNull()
    })

    it('falls back to hotel_nome as logo alt when there is no nome fantasia', async () => {
      await render_pronta({ tema: TEMA, hotel_nome_fantasia: undefined })

      expect(
        screen.getAllByRole('img', { name: 'Hotel Fazenda Paraíso' })
      ).toHaveLength(2)
    })

    // US3
    it('keeps the system default when tema is null', async () => {
      const raiz = await render_pronta({ tema: null })

      expect(raiz.style.getPropertyValue('--primary')).toBe('')
      expect(raiz.style.getPropertyValue('--orcamento-fundo')).toBe('')
      expect(screen.getAllByTestId('marca-hotel-icone-padrao')).toHaveLength(2)
    })

    it('applies the palette but shows the default icon when the logo is null', async () => {
      const raiz = await render_pronta({
        tema: { ...TEMA, logo_principal: null },
      })

      expect(raiz.style.getPropertyValue('--primary')).toBe('#7c3aed')
      expect(screen.getAllByTestId('marca-hotel-icone-padrao')).toHaveLength(2)
      expect(screen.queryByRole('img')).toBeNull()
    })

    it('falls back per color when a color is not a valid HEX', async () => {
      const raiz = await render_pronta({
        tema: { ...TEMA, cor_primaria: 'azul' },
      })

      expect(raiz.style.getPropertyValue('--primary')).toBe('')
      expect(raiz.style.getPropertyValue('--primary-foreground')).toBe('')
      expect(raiz.style.getPropertyValue('--orcamento-fundo')).toBe('#fff7ed')
    })

    it('renders the loading state without the hotel theme wrapper', () => {
      vi.mocked(orcamentosService.getPublico).mockReturnValue(
        new Promise(() => {})
      )

      render_pagina()

      expect(screen.queryByTestId('orcamento-publico')).toBeNull()
    })

    it('renders the not-found state without the hotel theme wrapper', async () => {
      vi.mocked(orcamentosService.getPublico).mockRejectedValue(
        new Error('Não encontrado')
      )

      render_pagina()

      expect(
        await screen.findByRole('heading', { name: 'Proposta não encontrada' })
      ).toBeInTheDocument()
      expect(screen.queryByTestId('orcamento-publico')).toBeNull()
    })
  })
})
