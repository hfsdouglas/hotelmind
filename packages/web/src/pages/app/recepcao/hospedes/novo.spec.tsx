import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'
import {
  CEP_FOUND,
  CEP_UNAVAILABLE,
  cep_lookup_requests,
} from '@/mocks/ceps/ceps_handlers'
import { GUEST_DOCUMENT_CONFLICT_MESSAGE } from '@/mocks/guests/guests_handlers'
import { server } from '@/mocks/server'
import { NewGuestPage } from './novo'

const BASE_URL = 'http://localhost:3000'

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/recepcao/hospedes/novo']}>
        <Toaster />
        <Routes>
          <Route path="/recepcao/hospedes/novo" element={<NewGuestPage />} />
          <Route path="/recepcao/hospedes" element={<p>Lista de hóspedes</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return userEvent.setup()
}

async function choose_cpf(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('combobox', { name: /tipo de documento/i }))
  await user.click(await screen.findByRole('option', { name: /^cpf$/i }))
}

describe('NewGuestPage', () => {
  it('creates the guest, shows a toast and goes back to the list', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(`${BASE_URL}/guests`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
          {
            id: 'guest-new',
            nome_completo: 'Paula Lima',
            tipo_documento: null,
            numero_documento: null,
            data_nascimento: null,
            nacionalidade: null,
            sexo: null,
            profissao: null,
            telefone: null,
            email: 'paula@example.com',
            endereco: null,
            created_at: '2026-11-27T00:00:00.000Z',
            updated_at: '2026-11-27T00:00:00.000Z',
          },
          { status: 201 }
        )
      })
    )
    const user = renderPage()

    expect(
      screen.getByRole('heading', { name: /novo hóspede/i })
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText(/^nome completo/i), 'Paula Lima')
    await user.type(screen.getByLabelText(/^e-mail/i), 'paula@example.com')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(await screen.findByText(/hóspede cadastrado/i)).toBeInTheDocument()
    expect(await screen.findByText('Lista de hóspedes')).toBeInTheDocument()
    expect(body).toMatchObject({
      nome_completo: 'Paula Lima',
      email: 'paula@example.com',
    })
    expect(body).not.toHaveProperty('hotel_id')
  })

  it('shows the validation messages and does not call the API', async () => {
    let called = false
    server.use(
      http.post(`${BASE_URL}/guests`, () => {
        called = true
        return HttpResponse.json({}, { status: 201 })
      })
    )
    const user = renderPage()

    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(
      await screen.findByText(/nome completo é obrigatório/i)
    ).toBeInTheDocument()
    expect(called).toBe(false)
  })

  it('shows the API message when the document already exists and stays on the form', async () => {
    const user = renderPage()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Outra Maria')
    await choose_cpf(user)
    await user.type(
      screen.getByLabelText(/número do documento/i),
      '529.982.247-25'
    )
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(
      await screen.findByText(GUEST_DOCUMENT_CONFLICT_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.queryByText('Lista de hóspedes')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^nome completo/i)).toHaveValue('Outra Maria')
  })

  it('disables saving while the creation is pending', async () => {
    let release: () => void = () => {}
    server.use(
      http.post(
        `${BASE_URL}/guests`,
        () =>
          new Promise<Response>(resolve => {
            release = () =>
              resolve(HttpResponse.json({ message: 'x' }, { status: 500 }))
          })
      )
    )
    const user = renderPage()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Paula Lima')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /salvar|salvando/i })
      ).toBeDisabled()
    })
    release()
  })

  it('sends the masked phone and CEP as digits only (CA20)', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(`${BASE_URL}/guests`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
          { id: 'guest-new', ...body, created_at: '', updated_at: '' },
          { status: 201 }
        )
      })
    )
    const user = renderPage()

    await user.type(screen.getByLabelText(/^nome completo/i), 'Paula Lima')
    await user.type(screen.getByLabelText(/^telefone/i), '37999990000')
    await user.type(screen.getByLabelText(/^cep/i), '35500000')
    expect(screen.getByLabelText(/^telefone/i)).toHaveValue('(37) 99999-0000')
    expect(screen.getByLabelText(/^cep/i)).toHaveValue('35500-000')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await screen.findByText('Lista de hóspedes')
    expect(body?.telefone).toBe('37999990000')
    expect(body?.endereco).toMatchObject({ cep: '35500000' })
    expect(body?.email).toBeNull()
  })

  describe('CEP lookup', () => {
    function capture_post() {
      const captured: { body?: Record<string, unknown> } = {}
      server.use(
        http.post(`${BASE_URL}/guests`, async ({ request }) => {
          captured.body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json(
            {
              id: 'guest-new',
              ...captured.body,
              created_at: '',
              updated_at: '',
            },
            { status: 201 }
          )
        })
      )
      return captured
    }

    it('fills the address from the CEP and sends estrangeiro false and the cmun (CA01)', async () => {
      const captured = capture_post()
      const user = renderPage()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Paula Lima')
      await user.type(screen.getByLabelText(/^cep/i), CEP_FOUND)
      await waitFor(() =>
        expect(screen.getByLabelText(/^logradouro/i)).toHaveValue(
          'Avenida Paulista'
        )
      )
      await user.type(screen.getByLabelText(/^número$/i), '1578')
      await user.click(screen.getByRole('button', { name: /salvar/i }))

      await screen.findByText('Lista de hóspedes')
      expect(captured.body?.endereco).toMatchObject({
        cep: '01310930',
        logradouro: 'Avenida Paulista',
        numero_endereco: '1578',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        estado: 'SP',
        pais_residencia: 'Brasil',
        estrangeiro: false,
        cmun: '3550308',
      })
    })

    it('sends a foreign postal code with estrangeiro true, cmun null and no lookup (CA03)', async () => {
      const captured = capture_post()
      const user = renderPage()

      await user.type(screen.getByLabelText(/^nome completo/i), 'John Smith')
      await user.click(screen.getByRole('checkbox', { name: 'Estrangeiro' }))
      await user.type(screen.getByLabelText(/^cep/i), 'SW1A 1AA')
      await user.click(screen.getByRole('button', { name: /salvar/i }))

      await screen.findByText('Lista de hóspedes')
      expect(captured.body?.endereco).toMatchObject({
        cep: 'SW1A 1AA',
        estrangeiro: true,
        cmun: null,
      })
      expect(cep_lookup_requests).toHaveLength(0)
    })

    it('shows the unavailable toast and still saves the manual address (CA08)', async () => {
      const captured = capture_post()
      const user = renderPage()

      await user.type(screen.getByLabelText(/^nome completo/i), 'Paula Lima')
      await user.type(screen.getByLabelText(/^cep/i), CEP_UNAVAILABLE)
      expect(
        await screen.findByText(
          'Serviço de consulta de endereços indisponível no momento'
        )
      ).toBeInTheDocument()
      await user.type(screen.getByLabelText(/^cidade/i), 'Oliveira')
      await user.click(screen.getByRole('button', { name: /salvar/i }))

      await screen.findByText('Lista de hóspedes')
      expect(captured.body?.endereco).toMatchObject({
        cep: CEP_UNAVAILABLE,
        cidade: 'Oliveira',
        cmun: null,
      })
    })
  })
})
