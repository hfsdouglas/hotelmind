import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import {
  STATION_CONFLICT_MESSAGE,
  STATIONS_URL,
  use_stations_api,
} from '@/tests/utils/stations_api'
import { NewStationPage } from './novo'

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/configuracoes/estacoes/novo']}>
        <Toaster />
        <Routes>
          <Route
            path="/configuracoes/estacoes/novo"
            element={<NewStationPage />}
          />
          <Route
            path="/configuracoes/estacoes"
            element={<p>Lista de estações</p>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return userEvent.setup()
}

describe('NewStationPage (CA13)', () => {
  it('shows the "Nova Estação" form with the map editor', () => {
    use_stations_api()
    renderPage()

    expect(
      screen.getByRole('heading', { name: /nova estação/i })
    ).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '2D' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '3D' })).toBeInTheDocument()
  })

  it('creates the station with its tables in one request, shows a toast and goes back to the list', async () => {
    const { requests } = use_stations_api()
    const user = renderPage()

    await user.type(screen.getByLabelText(/descrição/i), 'Lounge')
    await user.click(screen.getByRole('button', { name: /adicionar mesa/i }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/identificação/i), 'M1')
    await user.click(
      within(dialog).getByRole('button', { name: /adicionar|salvar/i })
    )
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(
      await screen.findByText(/estação (criada|cadastrada)/i)
    ).toBeInTheDocument()
    expect(await screen.findByText('Lista de estações')).toBeInTheDocument()
    const posts = requests.filter(r => r.method === 'POST')
    expect(posts).toHaveLength(1)
    expect(posts[0].body).toMatchObject({
      descricao: 'Lounge',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: [expect.objectContaining({ identificacao: 'M1' })],
    })
    expect(posts[0].body).not.toHaveProperty('hotel_id')
  })

  it('shows the API message for a duplicated description (409) and stays on the form', async () => {
    use_stations_api()
    const user = renderPage()

    await user.type(screen.getByLabelText(/descrição/i), 'restaurante')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(
      await screen.findByText(STATION_CONFLICT_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.queryByText('Lista de estações')).not.toBeInTheDocument()
  })

  it('shows the API message for an invalid layout (400)', async () => {
    server.use(
      http.post(STATIONS_URL, () =>
        HttpResponse.json(
          { message: 'Mesa fora dos limites do mapa.' },
          { status: 400 }
        )
      )
    )
    const user = renderPage()

    await user.type(screen.getByLabelText(/descrição/i), 'Lounge')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(
      await screen.findByText('Mesa fora dos limites do mapa.')
    ).toBeInTheDocument()
    expect(screen.queryByText('Lista de estações')).not.toBeInTheDocument()
  })
})
