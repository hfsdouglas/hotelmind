import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { STATIONS_URL, use_stations_api } from '@/tests/utils/stations_api'
import { StationsTable } from './stations_table'

function renderTable(
  overrides: Partial<Parameters<typeof StationsTable>[0]> = {}
) {
  const props = {
    pagina: 1,
    limite: 50,
    busca: '',
    ordenar_por: '',
    direcao: 'asc' as const,
    isPending: false,
    onPageChange: vi.fn(),
    onLimitChange: vi.fn(),
    onSort: vi.fn(),
    onToggleActive: vi.fn(),
    onDelete: vi.fn(),
    ...overrides,
  }
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <StationsTable {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { props, user: userEvent.setup() }
}

function row_of(text: string) {
  return screen.getByText(text).closest('tr') as HTMLElement
}

describe('StationsTable (CA12)', () => {
  it('shows description, table count and status of each station', async () => {
    use_stations_api()
    renderTable()

    await screen.findByText('Restaurante')
    const restaurante = row_of('Restaurante')
    expect(within(restaurante).getByText('2')).toBeInTheDocument()
    expect(within(restaurante).getByText(/^ativa$/i)).toBeInTheDocument()
    const bar = row_of('Bar da Piscina')
    expect(within(bar).getByText('0')).toBeInTheDocument()
    expect(within(bar).getByText(/^inativa$/i)).toBeInTheDocument()
  })

  it('sends the pagination and search params to the API', async () => {
    const { requests } = use_stations_api()
    renderTable({ pagina: 2, limite: 100, busca: 'bar' })

    await screen.findByRole('table')
    const last = requests.at(-1)?.url
    expect(last?.searchParams.get('pagina')).toBe('2')
    expect(last?.searchParams.get('limite')).toBe('100')
    expect(last?.searchParams.get('busca')).toBe('bar')
  })

  it('shows the empty state', async () => {
    use_stations_api([])
    renderTable()

    expect(
      await screen.findByText(/nenhuma estação cadastrada/i)
    ).toBeInTheDocument()
  })

  it('shows an error message when the API fails', async () => {
    server.use(
      http.get(STATIONS_URL, () =>
        HttpResponse.json({ message: 'Erro' }, { status: 500 })
      )
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderTable()

    expect(
      await screen.findByText(/não foi possível carregar/i)
    ).toBeInTheDocument()
    vi.mocked(console.error).mockRestore()
  })

  it('links each row to its edit page', async () => {
    use_stations_api()
    renderTable()

    expect(
      await screen.findByRole('link', { name: /editar restaurante/i })
    ).toHaveAttribute('href', '/configuracoes/estacoes/station-1/editar')
  })

  it('offers deactivate for an active station and activate for an inactive one', async () => {
    use_stations_api()
    const { props, user } = renderTable()

    await user.click(
      await screen.findByRole('button', { name: /desativar restaurante/i })
    )
    await user.click(
      screen.getByRole('button', { name: /^ativar bar da piscina/i })
    )

    expect(props.onToggleActive).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ id: 'station-1', ativa: true })
    )
    expect(props.onToggleActive).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ id: 'station-2', ativa: false })
    )
  })

  it('asks the parent to delete the chosen station', async () => {
    use_stations_api()
    const { props, user } = renderTable()

    await user.click(
      await screen.findByRole('button', { name: /excluir bar da piscina/i })
    )

    expect(props.onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'station-2', descricao: 'Bar da Piscina' })
    )
  })
})
