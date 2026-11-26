import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { EditarGrupoPage } from './[id]/editar'

const BASE_URL = 'http://localhost:3000'

const mockGrupo = {
  id: 'grupo-1',
  grupo: 'Recepção e Atendimento',
  descricao: 'Acesso total aos quartos e reservas',
  status: 'S',
}

const mockRotas = [
  {
    id: 'rota-1',
    modulo: 'Recepção',
    recurso: 'Check-in',
    rota: '/checkin',
    icone: null,
    ordem: 1,
    ativo: true,
  },
]

function renderEditar(grupo: typeof mockGrupo & { master: string }) {
  server.use(
    http.get(`${BASE_URL}/grupos/grupo-1`, () => HttpResponse.json(grupo)),
    http.get(`${BASE_URL}/grupos/grupo-1/rotas`, () =>
      HttpResponse.json(mockRotas)
    ),
    http.get(`${BASE_URL}/rotas`, () => HttpResponse.json(mockRotas))
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/grupos/grupo-1/editar']}>
        <Routes>
          <Route path="/grupos/:id/editar" element={<EditarGrupoPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('EditarGrupoPage', () => {
  it('loads and displays existing grupo data in form', async () => {
    server.use(
      http.get(`${BASE_URL}/grupos/grupo-1`, () =>
        HttpResponse.json(mockGrupo)
      ),
      http.get(`${BASE_URL}/grupos/grupo-1/rotas`, () =>
        HttpResponse.json(mockRotas)
      ),
      http.get(`${BASE_URL}/rotas`, () => HttpResponse.json(mockRotas))
    )

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/grupos/grupo-1/editar']}>
          <Routes>
            <Route path="/grupos/:id/editar" element={<EditarGrupoPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )

    expect(
      await screen.findByDisplayValue('Recepção e Atendimento')
    ).toBeInTheDocument()
    expect(
      screen.getByDisplayValue('Acesso total aos quartos e reservas')
    ).toBeInTheDocument()
  })

  it('checks Sim when the stored master is S', async () => {
    renderEditar({ ...mockGrupo, master: 'S' })

    await screen.findByDisplayValue('Recepção e Atendimento')

    await waitFor(() => {
      expect(screen.getByRole('radio', { name: 'Sim' })).toBeChecked()
    })
    expect(screen.getByRole('radio', { name: 'Não' })).not.toBeChecked()
  })

  it('checks Não when the stored master is N', async () => {
    renderEditar({ ...mockGrupo, master: 'N' })

    await screen.findByDisplayValue('Recepção e Atendimento')

    await waitFor(() => {
      expect(screen.getByRole('radio', { name: 'Não' })).toBeChecked()
    })
    expect(screen.getByRole('radio', { name: 'Sim' })).not.toBeChecked()
  })

  it('sends master S in the PUT body after switching to Sim', async () => {
    let body: { master?: string } | undefined
    server.use(
      http.put(`${BASE_URL}/grupos/grupo-1`, async ({ request }) => {
        body = (await request.json()) as { master?: string }
        return HttpResponse.json({ ...mockGrupo, master: 'S' })
      }),
      http.put(`${BASE_URL}/grupos/grupo-1/rotas`, () =>
        HttpResponse.json(mockRotas)
      )
    )
    const user = userEvent.setup()
    renderEditar({ ...mockGrupo, master: 'N' })
    await screen.findByDisplayValue('Recepção e Atendimento')
    await waitFor(() => {
      expect(screen.getByRole('radio', { name: 'Não' })).toBeChecked()
    })

    await user.click(screen.getByRole('radio', { name: 'Sim' }))
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(body?.master).toBe('S')
    })
  })

  describe('política de desconto (spec 042)', () => {
    const PERMISSION =
      'Os usuários podem conceder desconto ilimitado no orçamento e na reserva'

    it('shows the stored limit and the checked unlimited permission', async () => {
      renderEditar({
        ...mockGrupo,
        master: 'N',
        discount_limit: 15,
        unlimited_discount_allowed: true,
      } as never)

      await screen.findByDisplayValue('Recepção e Atendimento')

      await waitFor(() => {
        expect(screen.getByLabelText('Limite Desc. (%)')).toHaveDisplayValue(
          '15'
        )
      })
      expect(screen.getByRole('checkbox', { name: PERMISSION })).toBeChecked()
    })

    it('shows limit 0 and the unchecked permission for a group without policy', async () => {
      renderEditar({
        ...mockGrupo,
        master: 'N',
        discount_limit: 0,
        unlimited_discount_allowed: false,
      } as never)

      await screen.findByDisplayValue('Recepção e Atendimento')

      expect(screen.getByLabelText('Limite Desc. (%)')).toHaveDisplayValue('0')
      expect(
        screen.getByRole('checkbox', { name: PERMISSION })
      ).not.toBeChecked()
    })

    it('sends the edited limit and permission in the PUT body', async () => {
      let body: Record<string, unknown> | undefined
      server.use(
        http.put(`${BASE_URL}/grupos/grupo-1`, async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json({ ...mockGrupo, master: 'N' })
        }),
        http.put(`${BASE_URL}/grupos/grupo-1/rotas`, () =>
          HttpResponse.json(mockRotas)
        )
      )
      const user = userEvent.setup()
      renderEditar({
        ...mockGrupo,
        master: 'N',
        discount_limit: 0,
        unlimited_discount_allowed: false,
      } as never)
      await screen.findByDisplayValue('Recepção e Atendimento')

      const limite = screen.getByLabelText('Limite Desc. (%)')
      await user.clear(limite)
      await user.type(limite, '25')
      await user.click(screen.getByRole('checkbox', { name: PERMISSION }))
      await user.click(screen.getByRole('button', { name: /salvar/i }))

      await waitFor(() => {
        expect(body?.discount_limit).toBe(25)
        expect(body?.unlimited_discount_allowed).toBe(true)
      })
    })
  })
})
