import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Suspense } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'
import {
  make_station,
  OTHER_HOTEL_STATION_ID,
  STATION_CONFLICT_MESSAGE,
  STATION_NOT_FOUND_MESSAGE,
  use_stations_api,
} from '@/tests/utils/stations_api'
import { EditStationPage } from './[id]/editar'

function renderPage(id = 'station-1') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/configuracoes/estacoes/${id}/editar`]}>
        <Toaster />
        <Suspense fallback={<p>Carregando</p>}>
          <Routes>
            <Route
              path="/configuracoes/estacoes/:id/editar"
              element={<EditStationPage />}
            />
            <Route
              path="/configuracoes/estacoes"
              element={<p>Lista de estações</p>}
            />
          </Routes>
        </Suspense>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return userEvent.setup()
}

describe('EditStationPage (CA13, CA15)', () => {
  it('loads the station data and its tables on the map', async () => {
    use_stations_api()
    renderPage()

    expect(
      await screen.findByRole('heading', { name: /editar estação/i })
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/descrição/i)).toHaveValue('Restaurante')
    expect(screen.getByRole('button', { name: /varanda/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /janela/i })).toBeInTheDocument()
  })

  it('saves data and moved tables together, shows a toast and goes back to the list', async () => {
    const { requests } = use_stations_api()
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: /varanda/i }))
    await user.keyboard('{ArrowDown}')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(await screen.findByText(/estação atualizada/i)).toBeInTheDocument()
    expect(await screen.findByText('Lista de estações')).toBeInTheDocument()
    const put = requests.find(r => r.method === 'PUT')
    expect(put?.url.pathname).toBe('/stations/station-1')
    expect(put?.body).toMatchObject({
      descricao: 'Restaurante',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: expect.arrayContaining([
        expect.objectContaining({ id: 'table-1', posicao_y: 1 }),
        expect.objectContaining({ id: 'table-2' }),
      ]),
    })
    expect(put?.body).not.toHaveProperty('hotel_id')
  })

  it('sends the remaining tables only after removing one', async () => {
    const { requests } = use_stations_api()
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: /janela/i }))
    await user.click(screen.getByRole('button', { name: /remover/i }))
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await screen.findByText('Lista de estações')
    const put = requests.find(r => r.method === 'PUT')
    expect(
      (put?.body as { mesas: { id?: string }[] }).mesas.map(m => m.id)
    ).toEqual(['table-1'])
  })

  it('keeps unsaved moves after switching to 3D and back (CA15)', async () => {
    use_stations_api()
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: /varanda/i }))
    await user.keyboard('{ArrowDown}')
    await user.click(screen.getByRole('tab', { name: '3D' }))
    expect(screen.getByText('Varanda')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: '2D' }))

    expect(screen.getByRole('button', { name: /varanda/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/descrição/i)).toHaveValue('Restaurante')
  })

  it('shows the API message for a duplicated description (409) and stays on the form', async () => {
    use_stations_api([
      make_station({ id: 'station-1', descricao: 'Restaurante' }),
      make_station({ id: 'station-2', descricao: 'Bar' }),
    ])
    const user = renderPage()

    const description = await screen.findByLabelText(/descrição/i)
    await user.clear(description)
    await user.type(description, 'BAR')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(
      await screen.findByText(STATION_CONFLICT_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.queryByText('Lista de estações')).not.toBeInTheDocument()
  })

  it('shows not found for a station of another hotel (tenancy)', async () => {
    use_stations_api()
    renderPage(OTHER_HOTEL_STATION_ID)

    expect(
      await screen.findByText(STATION_NOT_FOUND_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.queryByLabelText(/descrição/i)).not.toBeInTheDocument()
  })
})
