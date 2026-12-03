import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { GuestsTable } from './guests_table'

const BASE_URL = 'http://localhost:3000'

function renderTable(
  overrides: Partial<Parameters<typeof GuestsTable>[0]> = {}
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
    onDelete: vi.fn(),
    ...overrides,
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <GuestsTable {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { props, user: userEvent.setup() }
}

describe('GuestsTable', () => {
  let requests: URL[]

  beforeEach(() => {
    requests = []
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url)
      if (url.pathname === '/guests') requests.push(url)
    })
  })

  afterEach(() => {
    server.events.removeAllListeners()
  })

  it('lists the hotel guests with name, document, phone and email', async () => {
    renderTable()

    const row = (await screen.findByText('Maria Silva')).closest(
      'tr'
    ) as HTMLElement
    expect(row).toHaveTextContent(/529\.?982\.?247-?25/)
    expect(row).toHaveTextContent('maria@example.com')
    expect(screen.getByText('João Souza')).toBeInTheDocument()
    expect(screen.queryByText('Hóspede Outro Hotel')).not.toBeInTheDocument()
  })

  it('sends the pagination params to the API', async () => {
    renderTable({ pagina: 2, limite: 100, busca: 'maria' })

    await screen.findByRole('table')
    const last = requests[requests.length - 1]
    expect(last.searchParams.get('pagina')).toBe('2')
    expect(last.searchParams.get('limite')).toBe('100')
    expect(last.searchParams.get('busca')).toBe('maria')
  })

  it('shows the empty state', async () => {
    server.use(
      http.get(`${BASE_URL}/guests`, () =>
        HttpResponse.json({
          data: [],
          meta: { pagina: 1, limite: 50, total: 0, ultima_pagina: 1 },
        })
      )
    )
    renderTable()

    expect(
      await screen.findByText(/nenhum hóspede cadastrado/i)
    ).toBeInTheDocument()
  })

  it('shows an error message when the API fails', async () => {
    server.use(
      http.get(`${BASE_URL}/guests`, () =>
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
    renderTable()

    const link = await screen.findByRole('link', {
      name: /editar maria silva/i,
    })
    expect(link).toHaveAttribute('href', '/recepcao/hospedes/guest-1/editar')
  })

  it('asks the parent to delete the chosen guest', async () => {
    const { props, user } = renderTable()

    const row = (await screen.findByText('João Souza')).closest(
      'tr'
    ) as HTMLElement
    await user.click(
      within(row).getByRole('button', { name: /excluir joão souza/i })
    )

    expect(props.onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'guest-2', nome_completo: 'João Souza' })
    )
  })
})
