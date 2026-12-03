import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { Toaster } from 'sonner'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import {
  OTHER_HOTEL_STATION_ID,
  STATION_HAS_TABLES_MESSAGE,
  STATION_NOT_FOUND_MESSAGE,
  STATIONS_URL,
  use_stations_api,
} from '@/tests/utils/stations_api'
import { DeleteStationDialog } from './delete_station_dialog'

function renderDialog(station: { id: string; descricao: string }) {
  const onClose = vi.fn()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <DeleteStationDialog station={station} onClose={onClose} />
    </QueryClientProvider>
  )
  return { onClose, user: userEvent.setup() }
}

function confirm_button() {
  return screen.getByRole('button', { name: /^excluir$/i })
}

describe('DeleteStationDialog (CA08, CA12)', () => {
  it('asks for confirmation naming the station', () => {
    use_stations_api()
    renderDialog({ id: 'station-2', descricao: 'Bar da Piscina' })

    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent(/excluir estação/i)
    expect(dialog).toHaveTextContent('Bar da Piscina')
  })

  it('deletes a station without tables, shows a success toast and closes', async () => {
    const { store } = use_stations_api()
    const { onClose, user } = renderDialog({
      id: 'station-2',
      descricao: 'Bar da Piscina',
    })

    await user.click(confirm_button())

    expect(await screen.findByText(/estação excluída/i)).toBeInTheDocument()
    expect(store.map(s => s.id)).not.toContain('station-2')
    expect(onClose).toHaveBeenCalled()
  })

  it('shows the API message when the station has tables (409) and keeps it', async () => {
    const { store } = use_stations_api()
    const { user } = renderDialog({ id: 'station-1', descricao: 'Restaurante' })

    await user.click(confirm_button())

    expect(
      await screen.findByText(STATION_HAS_TABLES_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.queryByText(/estação excluída/i)).not.toBeInTheDocument()
    expect(store.map(s => s.id)).toContain('station-1')
  })

  it('shows not found for a station of another hotel (tenancy)', async () => {
    use_stations_api()
    const { user } = renderDialog({
      id: OTHER_HOTEL_STATION_ID,
      descricao: 'Outro Hotel',
    })

    await user.click(confirm_button())

    expect(
      await screen.findByText(STATION_NOT_FOUND_MESSAGE)
    ).toBeInTheDocument()
  })

  it('cancels without calling the API', async () => {
    const { requests } = use_stations_api()
    const { onClose, user } = renderDialog({
      id: 'station-2',
      descricao: 'Bar da Piscina',
    })

    await user.click(screen.getByRole('button', { name: /cancelar/i }))

    expect(onClose).toHaveBeenCalled()
    expect(requests.filter(r => r.method === 'DELETE')).toEqual([])
  })

  it('disables the confirmation while the deletion is pending', async () => {
    let release: () => void = () => {}
    server.use(
      http.delete(
        `${STATIONS_URL}/:id`,
        () =>
          new Promise<Response>(resolve => {
            release = () => resolve(new HttpResponse(null, { status: 204 }))
          })
      )
    )
    const { user } = renderDialog({
      id: 'station-2',
      descricao: 'Bar da Piscina',
    })

    await user.click(confirm_button())

    expect(
      await screen.findByRole('button', { name: /excluindo|excluir/i })
    ).toBeDisabled()
    release()
  })
})
