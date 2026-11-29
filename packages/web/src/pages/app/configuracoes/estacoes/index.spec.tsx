import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import {
  make_station,
  STATION_HAS_TABLES_MESSAGE,
  STATIONS_URL,
  use_stations_api,
} from '@/tests/utils/stations_api'
import { StationsPage } from './index'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

function current_search() {
  return new URLSearchParams(
    screen.getByTestId('location-search').textContent ?? ''
  )
}

function renderPage(entry = '/configuracoes/estacoes') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[entry]}>
        <Toaster />
        <StationsPage />
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return userEvent.setup()
}

function row_of(text: string) {
  return screen.getByText(text).closest('tr') as HTMLElement
}

describe('StationsPage (CA12)', () => {
  it('shows the title and the link to create a station', async () => {
    use_stations_api()
    renderPage()

    expect(
      screen.getByRole('heading', { name: /estações/i })
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /nova estação/i })).toHaveAttribute(
      'href',
      '/configuracoes/estacoes/novo'
    )
    await screen.findByText('Restaurante')
  })

  it('shows the skeleton while the list is loading', async () => {
    let release: () => void = () => {}
    server.use(
      http.get(
        STATIONS_URL,
        () =>
          new Promise<Response>(resolve => {
            release = () =>
              resolve(
                HttpResponse.json({
                  data: [],
                  meta: { pagina: 1, limite: 50, total: 0, ultima_pagina: 1 },
                })
              )
          })
      )
    )
    renderPage()

    const skeleton = await screen.findByLabelText('Carregando resultados')
    expect(skeleton).toHaveAttribute('aria-busy', 'true')
    release()
    expect(
      await screen.findByText(/nenhuma estação cadastrada/i)
    ).toBeInTheDocument()
  })

  it('lists the hotel stations requesting page 1 with 50 items', async () => {
    const { requests } = use_stations_api()
    renderPage()

    expect(await screen.findByText('Restaurante')).toBeInTheDocument()
    expect(screen.getByText('Bar da Piscina')).toBeInTheDocument()
    const first = requests[0].url
    expect(first.searchParams.get('pagina') ?? '1').toBe('1')
    expect(first.searchParams.get('limite')).toBe('50')
  })

  it('never shows a station the API did not return for the hotel (tenancy)', async () => {
    use_stations_api([make_station({ id: 'station-1', descricao: 'Lounge' })])
    renderPage()

    expect(await screen.findByText('Lounge')).toBeInTheDocument()
    expect(screen.queryByText('Restaurante')).not.toBeInTheDocument()
  })

  it('keeps the search in the URL, back on page 1, and sends it to the API', async () => {
    const { requests } = use_stations_api()
    const user = renderPage('/configuracoes/estacoes?pagina=2')

    const search = screen.getByPlaceholderText(/pesquisar/i)
    await user.type(search, 'piscina{Enter}')

    await waitFor(() => expect(current_search().get('busca')).toBe('piscina'))
    expect(current_search().get('pagina') ?? '1').toBe('1')
    await waitFor(() =>
      expect(requests.at(-1)?.url.searchParams.get('busca')).toBe('piscina')
    )
    expect(await screen.findByText('Bar da Piscina')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText('Restaurante')).not.toBeInTheDocument()
    )
  })

  it('reads pagina, limite, ordenar_por and direcao from the URL', async () => {
    const { requests } = use_stations_api()
    renderPage(
      '/configuracoes/estacoes?pagina=1&limite=100&ordenar_por=descricao&direcao=desc'
    )

    await screen.findByText('Restaurante')
    const url = requests[0].url
    expect(url.searchParams.get('limite')).toBe('100')
    expect(url.searchParams.get('ordenar_por')).toBe('descricao')
    expect(url.searchParams.get('direcao')).toBe('desc')
  })

  it('deactivates an active station and shows a toast', async () => {
    const { requests } = use_stations_api()
    const user = renderPage()

    await user.click(
      await screen.findByRole('button', { name: /desativar restaurante/i })
    )

    expect(await screen.findByText(/estação desativada/i)).toBeInTheDocument()
    expect(
      requests.some(
        r =>
          r.method === 'PATCH' &&
          r.url.pathname === '/stations/station-1/deactivate'
      )
    ).toBe(true)
    await waitFor(() =>
      expect(
        within(row_of('Restaurante')).getByText(/^inativa$/i)
      ).toBeInTheDocument()
    )
  })

  it('activates an inactive station and shows a toast', async () => {
    const { requests } = use_stations_api()
    const user = renderPage()

    await user.click(
      await screen.findByRole('button', { name: /^ativar bar da piscina/i })
    )

    expect(await screen.findByText(/estação ativada/i)).toBeInTheDocument()
    expect(
      requests.some(
        r =>
          r.method === 'PATCH' &&
          r.url.pathname === '/stations/station-2/activate'
      )
    ).toBe(true)
  })

  it('deletes a station without tables after confirmation', async () => {
    use_stations_api()
    const user = renderPage()

    await user.click(
      await screen.findByRole('button', { name: /excluir bar da piscina/i })
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: /^excluir$/i,
      })
    )

    expect(await screen.findByText(/estação excluída/i)).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText('Bar da Piscina')).not.toBeInTheDocument()
    )
  })

  it('shows the API message when deleting a station with tables (409)', async () => {
    use_stations_api()
    const user = renderPage()

    await user.click(
      await screen.findByRole('button', { name: /excluir restaurante/i })
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: /^excluir$/i,
      })
    )

    expect(
      await screen.findByText(STATION_HAS_TABLES_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.getByText('Restaurante')).toBeInTheDocument()
  })
})
