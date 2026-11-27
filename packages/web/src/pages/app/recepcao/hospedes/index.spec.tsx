import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { guest_linked_message } from '@/mocks/guests/guests_handlers'
import { server } from '@/mocks/server'
import { GuestsPage } from './index'

const BASE_URL = 'http://localhost:3000'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location-search">{location.search}</output>
}

function current_search() {
  return new URLSearchParams(
    screen.getByTestId('location-search').textContent ?? ''
  )
}

function renderPage(entry = '/recepcao/hospedes') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[entry]}>
        <Toaster />
        <GuestsPage />
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return userEvent.setup()
}

function row_of(name: string) {
  return screen.getByText(name).closest('tr') as HTMLElement
}

describe('GuestsPage', () => {
  let requests: URL[]

  beforeEach(() => {
    requests = []
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url)
      if (url.pathname === '/guests' && request.method === 'GET') {
        requests.push(url)
      }
    })
  })

  afterEach(() => {
    server.events.removeAllListeners()
  })

  describe('listar e buscar hóspedes', () => {
    it('shows the title and the link to register a guest', async () => {
      renderPage()

      expect(
        screen.getByRole('heading', { name: /hóspedes/i })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: /novo hóspede/i })
      ).toHaveAttribute('href', '/recepcao/hospedes/novo')
      await screen.findByText('Maria Silva')
    })

    it('shows the skeleton while the list is loading', async () => {
      let release: () => void = () => {}
      server.use(
        http.get(
          `${BASE_URL}/guests`,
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
        await screen.findByText(/nenhum hóspede cadastrado/i)
      ).toBeInTheDocument()
    })

    it('lists only the hotel guests, requesting page 1 with 50 items', async () => {
      renderPage()

      expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
      expect(screen.getByText('João Souza')).toBeInTheDocument()
      expect(screen.queryByText('Hóspede Outro Hotel')).not.toBeInTheDocument()
      const first = requests[0]
      expect(first.searchParams.get('pagina') ?? '1').toBe('1')
      expect(first.searchParams.get('limite')).toBe('50')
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
      renderPage()

      expect(
        await screen.findByText(/nenhum hóspede cadastrado/i)
      ).toBeInTheDocument()
    })

    it('shows an error message when the list fails', async () => {
      server.use(
        http.get(`${BASE_URL}/guests`, () =>
          HttpResponse.json({ message: 'Erro' }, { status: 500 })
        )
      )
      vi.spyOn(console, 'error').mockImplementation(() => {})
      renderPage()

      expect(
        await screen.findByText(/não foi possível carregar/i)
      ).toBeInTheDocument()
      vi.mocked(console.error).mockRestore()
    })

    it('searches into the URL and restarts at pagina=1', async () => {
      const user = renderPage('/recepcao/hospedes?pagina=3')
      await screen.findByRole('table')

      await user.type(
        screen.getByPlaceholderText(/pesquisar|buscar/i),
        'maria{Enter}'
      )

      await waitFor(() => {
        expect(current_search().get('busca')).toBe('maria')
      })
      expect(current_search().get('pagina')).toBe('1')
      await waitFor(() => {
        expect(screen.queryByText('João Souza')).not.toBeInTheDocument()
      })
      expect(screen.getByText('Maria Silva')).toBeInTheDocument()
      const last = requests[requests.length - 1]
      expect(last.searchParams.get('busca')).toBe('maria')
      expect(last.searchParams.get('pagina')).toBe('1')
    })

    it('never finds another hotel guest through the search', async () => {
      const user = renderPage()
      await screen.findByText('Maria Silva')

      await user.type(
        screen.getByPlaceholderText(/pesquisar|buscar/i),
        'Outro Hotel{Enter}'
      )

      expect(
        await screen.findByText(/nenhum hóspede cadastrado/i)
      ).toBeInTheDocument()
    })

    it('changes limite in the URL and restarts at pagina=1', async () => {
      const user = renderPage('/recepcao/hospedes?pagina=2')
      await user.click(
        await screen.findByRole('combobox', { name: /itens por página/i })
      )
      await user.click(await screen.findByRole('option', { name: '100' }))

      await waitFor(() => {
        expect(current_search().get('limite')).toBe('100')
      })
      expect(current_search().get('pagina')).toBe('1')
      await waitFor(() => {
        expect(requests[requests.length - 1].searchParams.get('limite')).toBe(
          '100'
        )
      })
    })
  })

  describe('excluir hóspede', () => {
    it('confirms, removes the guest from the list and shows a toast', async () => {
      const user = renderPage()
      await screen.findByText('João Souza')

      await user.click(
        within(row_of('João Souza')).getByRole('button', {
          name: /excluir joão souza/i,
        })
      )
      const dialog = await screen.findByRole('alertdialog')
      await user.click(
        within(dialog).getByRole('button', { name: /^excluir$/i })
      )

      expect(await screen.findByText(/hóspede excluído/i)).toBeInTheDocument()
      await waitFor(() => {
        expect(screen.queryByText('João Souza')).not.toBeInTheDocument()
      })
      expect(screen.getByText('Maria Silva')).toBeInTheDocument()
    })

    it('shows the API message and keeps a guest linked to reservations', async () => {
      const user = renderPage()
      await screen.findByText('Carlos Pereira')

      await user.click(
        within(row_of('Carlos Pereira')).getByRole('button', {
          name: /excluir carlos pereira/i,
        })
      )
      const dialog = await screen.findByRole('alertdialog')
      await user.click(
        within(dialog).getByRole('button', { name: /^excluir$/i })
      )

      expect(
        await screen.findByText(guest_linked_message(2))
      ).toBeInTheDocument()
      expect(screen.getByText('Carlos Pereira')).toBeInTheDocument()
    })
  })
})
