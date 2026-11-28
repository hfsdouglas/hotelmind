import type {
  FnrhPublicaView,
  FnrhTemaPublico,
  Hospede,
} from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reservasService } from '@/api/reservas.service'
import {
  CEP_FOUND,
  CEP_UNAVAILABLE,
  cep_lookup_requests,
} from '@/mocks/ceps/ceps_handlers'
import { server } from '@/mocks/server'
import { stub_image_loaded } from '@/tests/utils/stub_image_loaded'
import { FnrhPublicaPage } from './index'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', async importOriginal => ({
  ...(await importOriginal<typeof import('sonner')>()),
  toast,
}))

vi.mock('@/api/reservas.service', () => ({
  reservasService: {
    getFnrhPublica: vi.fn(),
    salvarFichaPublica: vi.fn(),
    enviarFnrhAoHotel: vi.fn(),
  },
}))

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
}

describe('FnrhPublicaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders public FNRH page with hotel summary and guest forms', async () => {
    vi.mocked(reservasService.getFnrhPublica).mockResolvedValue({
      hotel_nome: 'Hotel Fazenda das Palmeiras',
      titular_nome: 'Mariana Ximenes',
      check_in: '2026-12-10',
      check_out: '2026-12-15',
      quarto_identificacao: 'Suíte Presidencial 201',
      total_hospedes: 2,
      fnrh_enviada_em: null,
      hospedes: [
        {
          id: 'h1',
          hospede_id: null,
          posicao: 1,
          ficha_status: 'preenchida',
          preenchido_por: 'cliente',
          preenchido_em: '2026-11-04T10:00:00Z',
          nome_completo: 'Mariana Ximenes',
          nacionalidade: 'Brasileira',
          data_nascimento: '1985-04-26',
          sexo: 'F',
          profissao: 'Atriz',
          tipo_documento: 'cpf',
          numero_documento: '12345678909',
          logradouro: 'Av Atlantica',
          numero_endereco: '1000',
          complemento: 'Apto 101',
          bairro: 'Copacabana',
          cidade: 'Rio de Janeiro',
          estado: 'RJ',
          cep: '22000000',
          pais_residencia: 'Brasil',
          endereco_estrangeiro: false,
          cmun: null,
          telefone: '21988889999',
          email: 'mariana@example.com',
          motivo_viagem: 'Lazer / Férias',
          meio_transporte: 'Avião',
          responsavel_posicao: null,
        },
        {
          id: 'h2',
          hospede_id: null,
          posicao: 2,
          ficha_status: 'pendente',
          preenchido_por: null,
          preenchido_em: null,
          nome_completo: null,
          nacionalidade: null,
          data_nascimento: null,
          sexo: null,
          profissao: null,
          tipo_documento: null,
          numero_documento: null,
          logradouro: null,
          numero_endereco: null,
          complemento: null,
          bairro: null,
          cidade: null,
          estado: null,
          cep: null,
          pais_residencia: null,
          endereco_estrangeiro: false,
          cmun: null,
          telefone: null,
          email: null,
          motivo_viagem: null,
          meio_transporte: null,
          responsavel_posicao: null,
        },
      ],
    })

    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/fnrh/token-valido-123']}>
          <Routes>
            <Route path="/fnrh/:token" element={<FnrhPublicaPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        screen.getByText('Hotel Fazenda das Palmeiras')
      ).toBeInTheDocument()
      expect(screen.getAllByText('Mariana Ximenes').length).toBeGreaterThan(0)
      expect(screen.getByText('Suíte Presidencial 201')).toBeInTheDocument()
      expect(screen.getByText('1/2 preenchida(s)')).toBeInTheDocument()
      expect(screen.getByText('Enviar ao Hotel')).toBeDisabled()
    })
  })

  it('displays error screen when token is invalid or expired', async () => {
    vi.mocked(reservasService.getFnrhPublica).mockRejectedValue(
      new Error('Token não encontrado')
    )

    const queryClient = createQueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/fnrh/token-invalido']}>
          <Routes>
            <Route path="/fnrh/:token" element={<FnrhPublicaPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Ficha não disponível')).toBeInTheDocument()
      expect(
        screen.getByText(/Este link de ficha pode ter expirado/i)
      ).toBeInTheDocument()
    })
  })
})

describe('FnrhPublicaPage: tema do hotel', () => {
  const TEMA_A: FnrhTemaPublico = {
    logo_principal: 'data:image/png;base64,iVBORw0KGgo=',
    cor_primaria: '#7c3aed',
    cor_secundaria: '#64748b',
    cor_fundo: '#fdf4ff',
    cor_superficie: '#faf5ff',
    cor_texto_principal: '#1e1b4b',
    cor_texto_secundario: '#475569',
    cor_destaque: '#f59e0b',
  }

  function make_view(tema: FnrhTemaPublico | null): FnrhPublicaView {
    return {
      hotel_nome: 'Hotel Ametista',
      titular_nome: 'Mariana Ximenes',
      check_in: '2026-12-10',
      check_out: '2026-12-15',
      quarto_identificacao: '201',
      total_hospedes: 1,
      fnrh_enviada_em: null,
      hospedes: [],
      tema,
    }
  }

  function render_page() {
    return render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/fnrh/token-tema']}>
          <Routes>
            <Route path="/fnrh/:token" element={<FnrhPublicaPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )
  }

  function primary() {
    return document.documentElement.style.getPropertyValue('--primary')
  }

  beforeEach(() => {
    vi.clearAllMocks()
    stub_image_loaded()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute('style')
  })

  it('aplica a paleta e o logo do hotel e remove a paleta ao sair da página', async () => {
    vi.mocked(reservasService.getFnrhPublica).mockResolvedValue(
      make_view(TEMA_A)
    )

    const { unmount } = render_page()

    expect(
      await screen.findByRole('heading', { name: 'Hotel Ametista' })
    ).toBeVisible()
    expect(
      await screen.findByRole('img', { name: 'Hotel Ametista' })
    ).toBeVisible()
    expect(primary()).toBe('#7c3aed')

    unmount()

    expect(primary()).toBe('')
  })

  it('mantém o visual padrão quando o hotel não tem tema', async () => {
    vi.mocked(reservasService.getFnrhPublica).mockResolvedValue(make_view(null))

    render_page()

    expect(
      await screen.findByRole('heading', { name: 'Hotel Ametista' })
    ).toBeVisible()
    expect(screen.getByTestId('fnrh-icone-hotel')).toBeVisible()
    expect(primary()).toBe('')
  })

  it('aplica as cores e mostra o ícone padrão quando o tema não tem logo', async () => {
    vi.mocked(reservasService.getFnrhPublica).mockResolvedValue(
      make_view({ ...TEMA_A, logo_principal: null })
    )

    render_page()

    expect(await screen.findByTestId('fnrh-icone-hotel')).toBeVisible()
    expect(primary()).toBe('#7c3aed')
  })

  it('não aplica paleta enquanto a consulta está pendente', () => {
    vi.mocked(reservasService.getFnrhPublica).mockReturnValue(
      new Promise(() => {})
    )

    render_page()

    expect(primary()).toBe('')
  })

  it('não aplica paleta quando o link é inválido', async () => {
    vi.mocked(reservasService.getFnrhPublica).mockRejectedValue(
      new Error('Token não encontrado')
    )

    render_page()

    expect(await screen.findByText('Ficha não disponível')).toBeVisible()
    expect(primary()).toBe('')
  })
})

describe('FnrhPublicaPage: consulta de CEP pela rota pública', () => {
  const TOKEN = 'token-publico-cep-123'

  function make_hospede(overrides: Partial<Hospede> = {}): Hospede {
    return {
      id: 'h1',
      posicao: 1,
      ficha_status: 'pendente',
      preenchido_por: null,
      preenchido_em: null,
      nome_completo: 'Mariana Ximenes',
      nacionalidade: 'Brasileira',
      data_nascimento: '1985-04-26',
      sexo: 'F',
      profissao: 'Atriz',
      tipo_documento: 'cpf',
      numero_documento: '12345678909',
      logradouro: null,
      numero_endereco: '1000',
      complemento: null,
      bairro: null,
      cidade: null,
      estado: null,
      cep: null,
      pais_residencia: 'Brasil',
      endereco_estrangeiro: false,
      cmun: null,
      telefone: '21988889999',
      email: 'mariana@example.com',
      motivo_viagem: 'Lazer / Férias',
      meio_transporte: 'Avião',
      responsavel_posicao: null,
      ...overrides,
    } as Hospede
  }

  function render_page(hospedes: Hospede[]) {
    vi.mocked(reservasService.getFnrhPublica).mockResolvedValue({
      hotel_nome: 'Hotel Fazenda das Palmeiras',
      titular_nome: 'Mariana Ximenes',
      check_in: '2026-12-10',
      check_out: '2026-12-15',
      quarto_identificacao: '201',
      total_hospedes: hospedes.length,
      fnrh_enviada_em: null,
      hospedes,
      tema: null,
    } as FnrhPublicaView)
    vi.mocked(reservasService.salvarFichaPublica).mockImplementation(
      async (_token, posicao, dados) =>
        ({ ...make_hospede(), ...dados, posicao }) as never
    )
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={[`/fnrh/${TOKEN}`]}>
          <Routes>
            <Route path="/fnrh/:token" element={<FnrhPublicaPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )
    return userEvent.setup()
  }

  const cep_input = () => screen.findByRole('textbox', { name: /^CEP/ })
  const estrangeiro = () =>
    screen.getByRole('checkbox', { name: 'Estrangeiro' })
  const salvar = () => screen.getByRole('button', { name: /salvar ficha/i })

  beforeEach(() => vi.clearAllMocks())

  it('põe CEP e "Estrangeiro" antes dos demais campos do endereço (CA02)', async () => {
    render_page([make_hospede()])

    const cep = await cep_input()
    const segue = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

    expect(segue(cep, estrangeiro())).toBe(true)
    for (const rotulo of [
      'Logradouro / Rua',
      'Número',
      'Bairro',
      'Cidade',
      'UF',
      'País de Residência',
    ]) {
      expect(segue(estrangeiro(), screen.getByText(rotulo))).toBe(true)
    }
  })

  it('preenche o endereço consultando pela rota com token, sem JWT, e envia o cmun (US2, CA01)', async () => {
    let rota_autenticada = false
    server.use(
      http.get('http://localhost:3000/ceps/:cep', () => {
        rota_autenticada = true
        return HttpResponse.json({ message: 'x' }, { status: 401 })
      })
    )
    const user = render_page([make_hospede()])

    await user.type(await cep_input(), CEP_FOUND)

    expect(
      await screen.findByDisplayValue('Avenida Paulista')
    ).toBeInTheDocument()
    expect(screen.getByDisplayValue('Bela Vista')).toBeInTheDocument()
    expect(screen.getByDisplayValue('São Paulo')).toBeInTheDocument()
    expect(screen.getByDisplayValue('SP')).toBeInTheDocument()
    expect(rota_autenticada).toBe(false)
    expect(cep_lookup_requests).toEqual([CEP_FOUND])

    await user.click(salvar())
    await waitFor(() =>
      expect(reservasService.salvarFichaPublica).toHaveBeenCalledWith(
        TOKEN,
        1,
        expect.objectContaining({
          cep: '01310930',
          logradouro: 'Avenida Paulista',
          numero_endereco: '1000',
          endereco_estrangeiro: false,
          cmun: '3550308',
        })
      )
    )
  })

  it('aceita código postal estrangeiro sem consulta e envia cmun null (US3, CA03)', async () => {
    const user = render_page([make_hospede()])

    await cep_input()
    await user.click(estrangeiro())
    await user.type(await cep_input(), 'SW1A 1AA')
    await user.click(salvar())

    expect(await cep_input()).toHaveValue('SW1A 1AA')
    expect(cep_lookup_requests).toHaveLength(0)
    await waitFor(() =>
      expect(reservasService.salvarFichaPublica).toHaveBeenCalledWith(
        TOKEN,
        1,
        expect.objectContaining({
          cep: 'SW1A 1AA',
          endereco_estrangeiro: true,
          cmun: null,
        })
      )
    )
  })

  it('mostra o toast de indisponível e ainda envia a ficha (US4, CA08)', async () => {
    const user = render_page([make_hospede()])

    await user.type(await cep_input(), CEP_UNAVAILABLE)
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Serviço de consulta de endereços indisponível no momento'
      )
    )
    await user.click(salvar())

    await waitFor(() =>
      expect(reservasService.salvarFichaPublica).toHaveBeenCalledWith(
        TOKEN,
        1,
        expect.objectContaining({ cep: CEP_UNAVAILABLE, cmun: null })
      )
    )
  })

  it('copiar do titular leva endereco_estrangeiro e cmun (RF13)', async () => {
    const user = render_page([
      make_hospede({
        ficha_status: 'preenchida',
        cep: '01310930',
        logradouro: 'Avenida Paulista',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        estado: 'SP',
        endereco_estrangeiro: false,
        cmun: '3550308',
      }),
      make_hospede({
        id: 'h2',
        posicao: 2,
        nome_completo: null,
        numero_documento: null,
        numero_endereco: null,
      }),
    ])

    await user.click(await screen.findByRole('button', { name: /hóspede 2/i }))
    await user.click(screen.getByRole('button', { name: /copiar do titular/i }))
    await user.click(salvar())

    await waitFor(() =>
      expect(reservasService.salvarFichaPublica).toHaveBeenCalledWith(
        TOKEN,
        2,
        expect.objectContaining({
          cep: '01310930',
          endereco_estrangeiro: false,
          cmun: '3550308',
        })
      )
    )
    expect(cep_lookup_requests).toHaveLength(0)
  })

  it('copiar do titular estrangeiro marca "Estrangeiro" no hóspede (RF13)', async () => {
    const user = render_page([
      make_hospede({
        ficha_status: 'preenchida',
        cep: 'SW1A 1AA',
        logradouro: 'Downing Street',
        cidade: 'London',
        pais_residencia: 'Reino Unido',
        endereco_estrangeiro: true,
        cmun: null,
      }),
      make_hospede({ id: 'h2', posicao: 2, nome_completo: null }),
    ])

    await user.click(await screen.findByRole('button', { name: /hóspede 2/i }))
    await user.click(screen.getByRole('button', { name: /copiar do titular/i }))

    expect(estrangeiro()).toBeChecked()
    expect(await cep_input()).toHaveValue('SW1A 1AA')
  })

  it('abre a ficha salva sem consultar o CEP (CA12)', async () => {
    render_page([
      make_hospede({
        cep: '01310930',
        endereco_estrangeiro: false,
        cmun: '3550308',
      }),
    ])

    expect(await cep_input()).toHaveValue('01310-930')
    expect(estrangeiro()).not.toBeChecked()
    expect(cep_lookup_requests).toHaveLength(0)
  })
})

describe('FnrhPublicaPage: Rev. 1/Rev. 2 (posições virtuais, sem rascunho e sem concluir)', () => {
  const TOKEN = 'token-publico-rev1'

  function make_hospede(overrides: Partial<Hospede> = {}): Hospede {
    return {
      id: 'h1',
      hospede_id: 'guest-1',
      posicao: 1,
      ficha_status: 'pendente',
      preenchido_por: 'sistema',
      preenchido_em: '2026-11-01T12:00:00Z',
      nome_completo: 'Mariana Ximenes',
      nacionalidade: 'Brasileira',
      data_nascimento: '1985-04-26',
      sexo: 'F',
      profissao: 'Atriz',
      tipo_documento: 'cpf',
      numero_documento: '12345678909',
      logradouro: 'Av Atlantica',
      numero_endereco: '1000',
      complemento: null,
      bairro: 'Copacabana',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
      cep: '22000000',
      pais_residencia: 'Brasil',
      endereco_estrangeiro: false,
      cmun: null,
      telefone: '21988889999',
      email: 'mariana@example.com',
      motivo_viagem: 'Lazer / Férias',
      meio_transporte: 'Avião',
      responsavel_posicao: null,
      ...overrides,
    } as Hospede
  }

  const vazia = (posicao: number) =>
    make_hospede({
      id: null,
      hospede_id: null,
      posicao,
      preenchido_por: null,
      preenchido_em: null,
      nome_completo: null,
      nacionalidade: null,
      data_nascimento: null,
      sexo: null,
      profissao: null,
      tipo_documento: null,
      numero_documento: null,
      logradouro: null,
      numero_endereco: null,
      bairro: null,
      cidade: null,
      estado: null,
      cep: null,
      pais_residencia: null,
      telefone: null,
      email: null,
      motivo_viagem: null,
      meio_transporte: null,
    } as unknown as Partial<Hospede>)

  function render_page(hospedes: Hospede[]) {
    vi.mocked(reservasService.getFnrhPublica).mockResolvedValue({
      hotel_nome: 'Hotel Fazenda das Palmeiras',
      titular_nome: 'Mariana Ximenes',
      check_in: '2026-12-10',
      check_out: '2026-12-15',
      quarto_identificacao: '201',
      total_hospedes: hospedes.length,
      fnrh_enviada_em: null,
      hospedes,
      tema: null,
    } as FnrhPublicaView)
    vi.mocked(reservasService.salvarFichaPublica).mockImplementation(
      async (_token, posicao, dados) =>
        ({
          ...make_hospede(),
          ...dados,
          id: `h${posicao}`,
          posicao,
          ficha_status: 'preenchida',
          preenchido_por: 'cliente',
        }) as never
    )
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={[`/fnrh/${TOKEN}`]}>
          <Routes>
            <Route path="/fnrh/:token" element={<FnrhPublicaPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )
    return { user: userEvent.setup(), error }
  }

  beforeEach(() => vi.clearAllMocks())
  afterEach(() => vi.restoreAllMocks())

  it('lista as posições vazias (id null) com o rótulo "Hóspede N" e "Pendente" (CA24)', async () => {
    const { error } = render_page([make_hospede(), vazia(2), vazia(3)])

    expect(await screen.findByText('Hóspede 2')).toBeInTheDocument()
    expect(screen.getByText('Hóspede 3')).toBeInTheDocument()
    expect(screen.getAllByText('Pendente').length).toBeGreaterThanOrEqual(2)
    expect(error.mock.calls.some(call => String(call[0]).includes('key'))).toBe(
      false
    )
  })

  it('mostra só "Pendente"/"Preenchida": um status legado "rascunho" aparece como Pendente (CA28)', async () => {
    render_page([
      make_hospede({ ficha_status: 'rascunho' as Hospede['ficha_status'] }),
    ])

    expect(await screen.findByText('Pendente')).toBeInTheDocument()
    expect(screen.queryByText('Rascunho')).not.toBeInTheDocument()
  })

  it('salva a ficha do titular sem enviar concluir (RF28, CA28)', async () => {
    const { user } = render_page([make_hospede()])

    await user.click(
      await screen.findByRole('button', { name: /salvar ficha/i })
    )

    await waitFor(() =>
      expect(reservasService.salvarFichaPublica).toHaveBeenCalledTimes(1)
    )
    const [, posicao, dados] = vi.mocked(reservasService.salvarFichaPublica)
      .mock.calls[0]
    expect(posicao).toBe(1)
    expect(dados).not.toHaveProperty('concluir')
  })
})
