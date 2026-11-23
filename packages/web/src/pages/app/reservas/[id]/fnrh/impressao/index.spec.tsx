import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  LOGO_FUNDO_CLARO_DATA_URL,
  make_hotel_configuracao,
  make_hotel_tema,
} from '@/mocks/hotel_configuracao/hotel_configuracao_handlers'
import { RESERVA_SEM_HOSPEDES_ID } from '@/mocks/reservas/reservas_handlers'
import { server } from '@/mocks/server'
import { FichasFnrhImpressaoPage } from './index'

const BASE_URL = 'http://localhost:3000'
const CONFIG_URL = `${BASE_URL}/hoteis/configuracao`

class FakeImage {
  static instancias: FakeImage[] = []
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src = ''
  constructor() {
    FakeImage.instancias.push(this)
  }
}

const imagem_original = globalThis.Image

function render_pagina(reserva_id = 'reserva-102') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/reservas/${reserva_id}/fnrh/impressao`]}>
        <Routes>
          <Route
            path="/reservas/:id/fnrh/impressao"
            element={<FichasFnrhImpressaoPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

function config_com_logo() {
  server.use(
    http.get(CONFIG_URL, () =>
      HttpResponse.json(
        make_hotel_configuracao({
          nome_fantasia: 'Pousada Mar Azul',
          nome_hotel: 'Hotel Mar Azul',
          tema: make_hotel_tema({ logo_principal: LOGO_FUNDO_CLARO_DATA_URL }),
        })
      )
    )
  )
}

function config(parcial: Parameters<typeof make_hotel_configuracao>[0]) {
  server.use(
    http.get(CONFIG_URL, () =>
      HttpResponse.json(make_hotel_configuracao(parcial))
    )
  )
}

async function aguardar_imagem() {
  await waitFor(() => expect(FakeImage.instancias.length).toBeGreaterThan(0))
}

let print: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  FakeImage.instancias = []
  globalThis.Image = FakeImage as unknown as typeof Image
  print = vi.spyOn(window, 'print').mockImplementation(() => {})
})

afterEach(() => {
  globalThis.Image = imagem_original
  vi.restoreAllMocks()
})

describe('FichasFnrhImpressaoPage', () => {
  it('shows a loading status and then one article per guest in order', async () => {
    render_pagina()

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Carregando fichas FNRH...')

    const fichas = await screen.findAllByRole('article')
    expect(fichas.map(f => f.getAttribute('aria-label'))).toEqual([
      'Ficha FNRH - Hóspede 1 de 2',
      'Ficha FNRH - Hóspede 2 de 2',
    ])
    const nome = within(fichas[1]).getByRole('group', {
      name: 'Nome completo - Full name',
    })
    expect(within(nome).getByText('Carlos Lima')).toBeInTheDocument()
  })

  it('prints once after loading when there is no logo', async () => {
    render_pagina()

    await screen.findAllByRole('article')

    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
  })

  it('waits for the logo before printing', async () => {
    config_com_logo()
    render_pagina()
    await screen.findAllByRole('article')
    await aguardar_imagem()

    expect(print).not.toHaveBeenCalled()
    act(() => FakeImage.instancias[0].onload?.())

    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
    for (const ficha of screen.getAllByRole('article')) {
      expect(
        within(ficha).getByRole('img', { name: 'Pousada Mar Azul' })
      ).toBeInTheDocument()
    }
  })

  it('prints again when clicking the screen-only Imprimir button', async () => {
    const user = userEvent.setup()
    render_pagina()
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
    const botao = screen.getByRole('button', { name: 'Imprimir' })

    await user.click(botao)

    expect(print).toHaveBeenCalledTimes(2)
    expect(botao).toHaveClass('print:hidden')
  })

  it('sets the document title with the reservation code', async () => {
    render_pagina()

    await waitFor(() =>
      expect(document.title).toBe('Fichas FNRH - Reserva RES-0102 | HotelMind')
    )
  })

  it('injects an A4 portrait @page style while mounted', async () => {
    const { unmount } = render_pagina()
    await screen.findAllByRole('article')

    const estilos = Array.from(document.querySelectorAll('style')).map(
      s => s.textContent ?? ''
    )
    expect(
      estilos.some(
        css => css.includes('@page') && css.includes('size: A4 portrait')
      )
    ).toBe(true)

    unmount()
    expect(
      Array.from(document.querySelectorAll('style')).some(s =>
        s.textContent?.includes('size: A4 portrait')
      )
    ).toBe(false)
  })
})

describe('estados de erro e fallback', () => {
  it('shows not found for a reservation of another hotel and never prints', async () => {
    render_pagina('reserva-de-outro-hotel')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Reserva não encontrada'
    )
    expect(screen.queryByRole('article')).toBeNull()
    expect(print).not.toHaveBeenCalled()
  })

  it('shows an alert when the reservation has no guests', async () => {
    render_pagina(RESERVA_SEM_HOSPEDES_ID)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nenhuma ficha FNRH cadastrada para esta reserva'
    )
    expect(print).not.toHaveBeenCalled()
  })

  it('shows an alert when the reservation request fails', async () => {
    server.use(
      http.get(`${BASE_URL}/reservas/:id`, () =>
        HttpResponse.json({ message: 'x' }, { status: 500 })
      )
    )
    render_pagina()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as fichas FNRH'
    )
    expect(print).not.toHaveBeenCalled()
  })

  it('shows the trade name as text when there is no theme', async () => {
    config({ nome_fantasia: 'Pousada Mar Azul', tema: null })
    render_pagina()

    const fichas = await screen.findAllByRole('article')

    for (const ficha of fichas) {
      expect(within(ficha).getByText('Pousada Mar Azul')).toBeInTheDocument()
      expect(within(ficha).queryByRole('img')).toBeNull()
    }
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
  })

  it('falls back to the hotel name when the trade name is empty', async () => {
    config({ nome_fantasia: '', nome_hotel: 'Hotel Mar Azul', tema: null })
    render_pagina()

    const fichas = await screen.findAllByRole('article')

    expect(within(fichas[0]).getByText('Hotel Mar Azul')).toBeInTheDocument()
  })

  it('shows the name instead of the logo when the logo fails to load', async () => {
    config_com_logo()
    render_pagina()
    await screen.findAllByRole('article')
    await aguardar_imagem()

    act(() => FakeImage.instancias[0].onerror?.())

    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
    for (const ficha of screen.getAllByRole('article')) {
      expect(within(ficha).queryByRole('img')).toBeNull()
      expect(within(ficha).getByText('Pousada Mar Azul')).toBeInTheDocument()
    }
  })

  it('renders sheets without brand when the configuration fails', async () => {
    server.use(
      http.get(CONFIG_URL, () =>
        HttpResponse.json({ message: 'x' }, { status: 500 })
      )
    )
    render_pagina()

    const fichas = await screen.findAllByRole('article')

    for (const ficha of fichas) {
      expect(within(ficha).queryByRole('img')).toBeNull()
      expect(within(ficha).queryByText('Pousada Mar Azul')).toBeNull()
    }
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
  })
})

describe('ajuste em uma folha A4 por hóspede', () => {
  it('keeps the A4 portrait @page with 12mm margins', async () => {
    render_pagina()
    await screen.findAllByRole('article')

    const css = Array.from(document.querySelectorAll('style'))
      .map(s => s.textContent ?? '')
      .find(c => c.includes('@page'))
    expect(css).toMatch(/size:\s*A4 portrait/)
    expect(css).toMatch(/margin:\s*12mm/)
  })

  it('renders exactly one bounded article per guest, last one without trailing break', async () => {
    render_pagina()

    const fichas = await screen.findAllByRole('article')

    expect(fichas).toHaveLength(2)
    for (const ficha of fichas) {
      expect(ficha).toHaveClass('break-after-page', 'last:break-after-auto')
      expect(ficha.className).toMatch(/print:overflow-hidden/)
    }
    const container = fichas[0].parentElement
    expect(container?.lastElementChild).toBe(fichas[1])
  })

  it('shows the bilingual model on each sheet', async () => {
    render_pagina()

    const fichas = await screen.findAllByRole('article')

    for (const ficha of fichas) {
      expect(
        within(ficha).getByRole('heading', {
          name: 'FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES',
        })
      ).toBeInTheDocument()
      expect(within(ficha).queryByRole('table')).toBeNull()
    }
  })
})
