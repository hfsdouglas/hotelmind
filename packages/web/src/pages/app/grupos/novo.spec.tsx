import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { NovoGrupoPage } from './novo'

const BASE_URL = 'http://localhost:3000'

const rotas = [
  {
    id: 'rota-1',
    modulo: 'Administração',
    recurso: 'Usuários',
    rota: '/usuarios',
    icone: null,
    ordem: 1,
    ativo: true,
  },
  {
    id: 'rota-2',
    modulo: 'Administração',
    recurso: 'Grupos',
    rota: '/grupos',
    icone: null,
    ordem: 2,
    ativo: true,
  },
]

function mockRotas() {
  server.use(http.get(`${BASE_URL}/rotas`, () => HttpResponse.json(rotas)))
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <Toaster />
        <NovoGrupoPage />
      </QueryClientProvider>
    </MemoryRouter>
  )
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nome *'), 'Recepção')
}

describe('NovoGrupoPage', () => {
  it('renders the access routes list grouped by module on the creation form', async () => {
    mockRotas()
    renderPage()

    expect(await screen.findByText('Rotas de acesso')).toBeInTheDocument()
    expect(await screen.findByText('Administração')).toBeInTheDocument()
    expect(screen.getByText('Usuários')).toBeInTheDocument()
    expect(screen.getByText('Grupos')).toBeInTheDocument()
  })

  it('creates the group then syncs the selected routes on submit', async () => {
    mockRotas()
    let syncedIds: string[] | undefined

    server.use(
      http.post(`${BASE_URL}/grupos`, () =>
        HttpResponse.json({
          id: 'grupo-1',
          grupo: 'Recepção',
          descricao: null,
          status: 'S',
        })
      ),
      http.put(`${BASE_URL}/grupos/grupo-1/rotas`, async ({ request }) => {
        const body = (await request.json()) as { rota_ids: string[] }
        syncedIds = body.rota_ids
        return HttpResponse.json(rotas)
      })
    )

    const user = userEvent.setup()
    renderPage()

    await fillRequiredFields(user)
    await user.click(await screen.findByText('Usuários'))
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(syncedIds).toEqual(['rota-1'])
    })
  })

  it('creates the group successfully when no routes are selected', async () => {
    mockRotas()
    let createCalled = false
    let syncCalled = false

    server.use(
      http.post(`${BASE_URL}/grupos`, () => {
        createCalled = true
        return HttpResponse.json({
          id: 'grupo-2',
          grupo: 'Sem rotas',
          descricao: null,
          status: 'S',
        })
      }),
      http.put(`${BASE_URL}/grupos/grupo-2/rotas`, async ({ request }) => {
        const body = (await request.json()) as { rota_ids: string[] }
        syncCalled = true
        expect(body.rota_ids).toEqual([])
        return HttpResponse.json([])
      })
    )

    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Rotas de acesso')

    await fillRequiredFields(user)
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(createCalled).toBe(true)
      expect(syncCalled).toBe(true)
    })
  })

  it('preselects Não for Master on a new group', async () => {
    mockRotas()
    renderPage()
    await screen.findByText('Rotas de acesso')

    expect(screen.getByRole('radio', { name: 'Não' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Sim' })).not.toBeChecked()
  })

  it('sends master S when Sim is selected before saving', async () => {
    mockRotas()
    let body: { master?: string } | undefined
    server.use(
      http.post(`${BASE_URL}/grupos`, async ({ request }) => {
        body = (await request.json()) as { master?: string }
        return HttpResponse.json({ id: 'grupo-3', grupo: 'Recepção' })
      }),
      http.put(`${BASE_URL}/grupos/grupo-3/rotas`, () => HttpResponse.json([]))
    )

    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Rotas de acesso')

    await fillRequiredFields(user)
    await user.click(screen.getByRole('radio', { name: 'Sim' }))
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(body?.master).toBe('S')
    })
  })

  it('sends master N when Master is left untouched', async () => {
    mockRotas()
    let body: { master?: string } | undefined
    server.use(
      http.post(`${BASE_URL}/grupos`, async ({ request }) => {
        body = (await request.json()) as { master?: string }
        return HttpResponse.json({ id: 'grupo-4', grupo: 'Recepção' })
      }),
      http.put(`${BASE_URL}/grupos/grupo-4/rotas`, () => HttpResponse.json([]))
    )

    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Rotas de acesso')

    await fillRequiredFields(user)
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(body?.master).toBe('N')
    })
  })

  describe('política de desconto (spec 042)', () => {
    const PERMISSION =
      'Os usuários podem conceder desconto ilimitado no orçamento e na reserva'

    it('shows "Limite Desc. (%)" with 0 and the unchecked unlimited discount permission', async () => {
      mockRotas()
      renderPage()
      await screen.findByText('Rotas de acesso')

      expect(screen.getByLabelText('Limite Desc. (%)')).toHaveDisplayValue('0')
      expect(
        screen.getByRole('heading', { name: 'Permissões' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('checkbox', { name: PERMISSION })
      ).not.toBeChecked()
    })

    it('sends discount_limit 0 and unlimited_discount_allowed false when untouched', async () => {
      mockRotas()
      let body: Record<string, unknown> | undefined
      server.use(
        http.post(`${BASE_URL}/grupos`, async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json({ id: 'grupo-5', grupo: 'Recepção' })
        }),
        http.put(`${BASE_URL}/grupos/grupo-5/rotas`, () =>
          HttpResponse.json([])
        )
      )
      const user = userEvent.setup()
      renderPage()
      await screen.findByText('Rotas de acesso')

      await fillRequiredFields(user)
      await user.click(screen.getByRole('button', { name: /salvar/i }))

      await waitFor(() => {
        expect(body?.discount_limit).toBe(0)
        expect(body?.unlimited_discount_allowed).toBe(false)
      })
    })

    it('sends the limit 15 and the unlimited permission when filled', async () => {
      mockRotas()
      let body: Record<string, unknown> | undefined
      server.use(
        http.post(`${BASE_URL}/grupos`, async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json({ id: 'grupo-6', grupo: 'Vendas' })
        }),
        http.put(`${BASE_URL}/grupos/grupo-6/rotas`, () =>
          HttpResponse.json([])
        )
      )
      const user = userEvent.setup()
      renderPage()
      await screen.findByText('Rotas de acesso')

      await fillRequiredFields(user)
      const limite = screen.getByLabelText('Limite Desc. (%)')
      await user.clear(limite)
      await user.type(limite, '15')
      await user.click(screen.getByRole('checkbox', { name: PERMISSION }))
      await user.click(screen.getByRole('button', { name: /salvar/i }))

      await waitFor(() => {
        expect(body?.discount_limit).toBe(15)
        expect(body?.unlimited_discount_allowed).toBe(true)
      })
    })

    it('blocks the submit and shows a validation message when the limit is above 100', async () => {
      mockRotas()
      let createCalled = false
      server.use(
        http.post(`${BASE_URL}/grupos`, () => {
          createCalled = true
          return HttpResponse.json({ id: 'grupo-7', grupo: 'Recepção' })
        })
      )
      const user = userEvent.setup()
      renderPage()
      await screen.findByText('Rotas de acesso')

      await fillRequiredFields(user)
      const limite = screen.getByLabelText('Limite Desc. (%)')
      await user.clear(limite)
      await user.type(limite, '101')
      await user.click(screen.getByRole('button', { name: /salvar/i }))

      expect(await screen.findByText(/0.*100/)).toBeInTheDocument()
      expect(createCalled).toBe(false)
    })
  })
})
