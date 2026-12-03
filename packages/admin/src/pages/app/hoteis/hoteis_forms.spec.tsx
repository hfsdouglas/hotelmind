import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hoteisService } from '@/api/hoteis.service'
import { rotasService } from '@/api/rotas.service'
import {
  CNPJ_FOUND,
  CNPJ_NOT_FOUND,
  CNPJ_PARTIAL,
  CNPJ_UNAVAILABLE,
  cnpj_found_fixture,
  cnpj_lookup_requests,
  cnpj_partial_fixture,
  reset_cnpj_lookup_requests,
} from '@/mocks/cnpjs/cnpjs_handlers'
import { HotelEditarPage } from './editar'
import { HotelNovoPage } from './novo'
import { HotelRotasPage } from './rotas'

vi.mock('@/api/hoteis.service', () => ({
  hoteisService: {
    create: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    getRotas: vi.fn(),
    setRotas: vi.fn(),
  },
}))

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

vi.mock('@/api/rotas.service', () => ({
  rotasService: {
    list: vi.fn(),
  },
}))

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

describe('Hotéis Forms Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('submits HotelNovoPage with valid data', async () => {
    const user = userEvent.setup()
    const queryClient = createQueryClient()
    vi.mocked(hoteisService.create).mockResolvedValue({
      id: 'h-new',
      nome_hotel: 'Novo Hotel Plaza',
      razao_social: 'Novo Hotel Plaza LTDA',
      nome_fantasia: 'Novo Hotel',
      cnpj: '11222333000144',
      email_comercial: 'contato@novoplaza.com',
      telefone_comercial: '11987654321',
      website: 'https://novoplaza.com',
      status: 'S',
      criado_em: '2026-01-01',
      atualizado_em: '2026-01-01',
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/hoteis/novo']}>
          <HotelNovoPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(
      screen.getByRole('heading', { name: 'Novo Hotel' })
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText('Nome do Hotel'), 'Novo Hotel Plaza')
    await user.type(
      screen.getByLabelText('Razão Social'),
      'Novo Hotel Plaza LTDA'
    )
    await user.type(screen.getByLabelText('Nome Fantasia'), 'Novo Hotel')
    await user.type(screen.getByLabelText('CNPJ'), '11222333000144')
    await user.type(
      screen.getByLabelText('E-mail Comercial'),
      'contato@novoplaza.com'
    )
    await user.type(screen.getByLabelText('Telefone Comercial'), '11987654321')

    const saveButton = screen.getByRole('button', { name: 'Salvar' })
    await user.click(saveButton)

    await waitFor(() => {
      expect(hoteisService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          nome_hotel: 'Novo Hotel Plaza',
          cnpj: '11222333000144',
        })
      )
    })
  })

  it('loads and updates hotel on HotelEditarPage', async () => {
    const user = userEvent.setup()
    const queryClient = createQueryClient()

    vi.mocked(hoteisService.findById).mockResolvedValue({
      id: 'h-1',
      nome_hotel: 'Hotel Sol Nascente',
      razao_social: 'Sol Nascente LTDA',
      nome_fantasia: 'Sol Nascente',
      cnpj: '99888777000166',
      email_comercial: 'hotel@sol.com',
      telefone_comercial: '11977776666',
      website: 'https://sol.com',
      status: 'S',
      criado_em: '2026-01-01',
      atualizado_em: '2026-01-01',
    })

    vi.mocked(hoteisService.update).mockResolvedValue({
      id: 'h-1',
      nome_hotel: 'Hotel Sol Nascente Premium',
      razao_social: 'Sol Nascente LTDA',
      nome_fantasia: 'Sol Nascente',
      cnpj: '99888777000166',
      email_comercial: 'hotel@sol.com',
      telefone_comercial: '11977776666',
      website: 'https://sol.com',
      status: 'S',
      criado_em: '2026-01-01',
      atualizado_em: '2026-01-01',
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/hoteis/h-1/editar']}>
          <Routes>
            <Route path="/hoteis/:id/editar" element={<HotelEditarPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(
      await screen.findByDisplayValue('Hotel Sol Nascente')
    ).toBeInTheDocument()

    const nameInput = screen.getByLabelText('Nome do Hotel')
    await user.clear(nameInput)
    await user.type(nameInput, 'Hotel Sol Nascente Premium')

    const saveButton = screen.getByRole('button', { name: 'Salvar' })
    await user.click(saveButton)

    await waitFor(() => {
      expect(hoteisService.update).toHaveBeenCalledWith(
        'h-1',
        expect.objectContaining({
          nome_hotel: 'Hotel Sol Nascente Premium',
        })
      )
    })
  })

  it('renders HotelRotasPage and saves route selection', async () => {
    const user = userEvent.setup()
    const queryClient = createQueryClient()

    vi.mocked(hoteisService.findById).mockResolvedValue({
      id: 'h-1',
      nome_hotel: 'Hotel Sol',
      razao_social: 'Sol LTDA',
      nome_fantasia: 'Sol',
      cnpj: '99888777000166',
      email_comercial: 'hotel@sol.com',
      telefone_comercial: '11977776666',
      website: '',
      status: 'S',
      criado_em: '2026-01-01',
      atualizado_em: '2026-01-01',
    })

    vi.mocked(rotasService.list).mockResolvedValue({
      data: [
        {
          id: 'r-1',
          modulo: 'Reservas',
          recurso: 'Check-in',
          rota: '/checkin',
          ordem: 1,
          ativo: true,
        },
      ],
      meta: { total: 1, pagina: 1, limite: 250, ultima_pagina: 1 },
    })

    vi.mocked(hoteisService.getRotas).mockResolvedValue([])
    vi.mocked(hoteisService.setRotas).mockResolvedValue({
      message: 'OK',
    } as never)

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/hoteis/h-1/rotas']}>
          <Routes>
            <Route path="/hoteis/:id/rotas" element={<HotelRotasPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(
      await screen.findByRole('heading', { name: 'Rotas do Hotel' })
    ).toBeInTheDocument()
    expect(await screen.findByText('Sol')).toBeInTheDocument()
    expect(screen.getByText('Check-in')).toBeInTheDocument()

    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)

    const saveButton = screen.getByRole('button', { name: 'Salvar' })
    await user.click(saveButton)

    await waitFor(() => {
      expect(hoteisService.setRotas).toHaveBeenCalledWith('h-1', ['r-1'])
    })
  })

  describe('consulta de CNPJ', () => {
    const SAVED_HOTEL = {
      id: 'h-1',
      nome_hotel: 'Hotel Sol Nascente',
      razao_social: 'Sol Nascente LTDA',
      nome_fantasia: 'Sol Nascente',
      cnpj: '99888777000166',
      email_comercial: 'hotel@sol.com',
      telefone_comercial: '11977776666',
      website: 'https://sol.com',
      status: 'S' as const,
      criado_em: '2026-01-01',
      atualizado_em: '2026-01-01',
    }

    beforeEach(() => {
      reset_cnpj_lookup_requests()
      vi.mocked(hoteisService.create).mockResolvedValue({
        ...SAVED_HOTEL,
        id: 'h-new',
      })
      vi.mocked(hoteisService.findById).mockResolvedValue(SAVED_HOTEL)
      vi.mocked(hoteisService.update).mockResolvedValue(SAVED_HOTEL)
    })

    function render_novo() {
      render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={['/hoteis/novo']}>
            <HotelNovoPage />
          </MemoryRouter>
        </QueryClientProvider>
      )
      return userEvent.setup()
    }

    async function render_editar() {
      render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={['/hoteis/h-1/editar']}>
            <Routes>
              <Route path="/hoteis/:id/editar" element={<HotelEditarPage />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      )
      await screen.findByDisplayValue('Hotel Sol Nascente')
      return userEvent.setup()
    }

    const cnpj_input = () => screen.getByLabelText('CNPJ')

    async function expect_company_filled() {
      await waitFor(() =>
        expect(screen.getByLabelText('Razão Social')).toHaveValue(
          cnpj_found_fixture.razao_social
        )
      )
      expect(screen.getByLabelText('Nome Fantasia')).toHaveValue(
        cnpj_found_fixture.nome_fantasia
      )
      expect(screen.getByLabelText('E-mail Comercial')).toHaveValue(
        cnpj_found_fixture.email
      )
      expect(screen.getByLabelText('Telefone Comercial')).toHaveValue(
        cnpj_found_fixture.telefone
      )
    }

    it('novo: preenche pelo CNPJ, mostra a máscara e envia o CNPJ em dígitos (CA11)', async () => {
      const user = render_novo()

      await user.type(screen.getByLabelText('Nome do Hotel'), 'Hotel Exemplo')
      await user.type(cnpj_input(), CNPJ_FOUND)

      await expect_company_filled()
      expect(cnpj_input()).toHaveValue('19.131.243/0001-97')
      expect(cnpj_lookup_requests).toEqual([CNPJ_FOUND])
      expect(screen.getByLabelText('Nome do Hotel')).toHaveValue(
        'Hotel Exemplo'
      )

      await user.click(screen.getByRole('button', { name: 'Salvar' }))

      await waitFor(() =>
        expect(hoteisService.create).toHaveBeenCalledWith(
          expect.objectContaining({
            nome_hotel: 'Hotel Exemplo',
            cnpj: CNPJ_FOUND,
            razao_social: cnpj_found_fixture.razao_social,
            nome_fantasia: cnpj_found_fixture.nome_fantasia,
            email_comercial: cnpj_found_fixture.email,
            telefone_comercial: cnpj_found_fixture.telefone,
          })
        )
      )
    })

    it('novo: mantém os campos cujo retorno é null (RF07)', async () => {
      const user = render_novo()

      await user.type(screen.getByLabelText('Nome Fantasia'), 'Minha Fantasia')
      await user.type(screen.getByLabelText('E-mail Comercial'), 'eu@hotel.com')
      await user.type(
        screen.getByLabelText('Telefone Comercial'),
        '11988887777'
      )
      await user.type(cnpj_input(), CNPJ_PARTIAL)

      await waitFor(() =>
        expect(screen.getByLabelText('Razão Social')).toHaveValue(
          cnpj_partial_fixture.razao_social
        )
      )
      expect(screen.getByLabelText('Nome Fantasia')).toHaveValue(
        'Minha Fantasia'
      )
      expect(screen.getByLabelText('E-mail Comercial')).toHaveValue(
        'eu@hotel.com'
      )
      expect(screen.getByLabelText('Telefone Comercial')).toHaveValue(
        '11988887777'
      )
    })

    it.each([
      [
        '404',
        CNPJ_NOT_FOUND,
        'warning',
        'CNPJ não encontrado. Preencha os dados manualmente.',
      ],
      [
        '503',
        CNPJ_UNAVAILABLE,
        'error',
        'Serviço de consulta de CNPJ indisponível no momento',
      ],
    ] as const)('novo: em %s mostra o toast, não preenche e continua salvável (CA12)', async (_status, cnpj, kind, message) => {
      const user = render_novo()

      await user.type(screen.getByLabelText('Nome do Hotel'), 'Hotel Manual')
      await user.type(screen.getByLabelText('Razão Social'), 'Manual LTDA')
      await user.type(screen.getByLabelText('Nome Fantasia'), 'Manual')
      await user.type(cnpj_input(), cnpj)
      await waitFor(() => expect(toast[kind]).toHaveBeenCalledWith(message))
      await user.type(
        screen.getByLabelText('E-mail Comercial'),
        'contato@manual.com'
      )
      await user.type(
        screen.getByLabelText('Telefone Comercial'),
        '11987654321'
      )

      expect(screen.getByLabelText('Razão Social')).toHaveValue('Manual LTDA')
      await user.click(screen.getByRole('button', { name: 'Salvar' }))

      await waitFor(() =>
        expect(hoteisService.create).toHaveBeenCalledWith(
          expect.objectContaining({ cnpj, razao_social: 'Manual LTDA' })
        )
      )
    })

    it('novo: reprova CNPJ com 13 dígitos (CA14)', async () => {
      const user = render_novo()

      await user.type(cnpj_input(), '1913124300019')
      await user.click(screen.getByRole('button', { name: 'Salvar' }))

      expect(
        await screen.findByText('CNPJ deve ter 14 dígitos')
      ).toBeInTheDocument()
      expect(hoteisService.create).not.toHaveBeenCalled()
    })

    it('editar: abre com o CNPJ salvo mascarado e não consulta /admin/cnpjs (CA11)', async () => {
      await render_editar()

      expect(cnpj_input()).toHaveValue('99.888.777/0001-66')
      expect(cnpj_lookup_requests).toHaveLength(0)
    })

    it('editar: preenche ao digitar um novo CNPJ e envia em dígitos (CA11)', async () => {
      const user = await render_editar()

      await user.clear(cnpj_input())
      await user.type(cnpj_input(), CNPJ_FOUND)

      await expect_company_filled()
      expect(screen.getByLabelText('Nome do Hotel')).toHaveValue(
        'Hotel Sol Nascente'
      )
      await user.click(screen.getByRole('button', { name: 'Salvar' }))

      await waitFor(() =>
        expect(hoteisService.update).toHaveBeenCalledWith(
          'h-1',
          expect.objectContaining({
            cnpj: CNPJ_FOUND,
            razao_social: cnpj_found_fixture.razao_social,
            email_comercial: cnpj_found_fixture.email,
          })
        )
      )
    })
  })
})
