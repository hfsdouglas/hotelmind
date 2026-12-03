import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'
import { cep_lookup_requests } from '@/mocks/ceps/ceps_handlers'
import {
  GUEST_DOCUMENT_CONFLICT_MESSAGE,
  GUEST_NOT_FOUND_MESSAGE,
  OTHER_HOTEL_GUEST_ID,
} from '@/mocks/guests/guests_handlers'
import { server } from '@/mocks/server'
import { EditGuestPage } from './[id]/editar'

const BASE_URL = 'http://localhost:3000'

function renderPage(id = 'guest-1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/recepcao/hospedes/${id}/editar`]}>
        <Toaster />
        <Routes>
          <Route
            path="/recepcao/hospedes/:id/editar"
            element={<EditGuestPage />}
          />
          <Route path="/recepcao/hospedes" element={<p>Lista de hóspedes</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
  return userEvent.setup()
}

describe('EditGuestPage', () => {
  it('loads the guest with its address into the form', async () => {
    renderPage()

    expect(await screen.findByDisplayValue('Maria Silva')).toBeInTheDocument()
    expect(screen.getByLabelText(/^e-mail/i)).toHaveValue('maria@example.com')
    expect(screen.getByLabelText(/^cidade/i)).toHaveValue('São Paulo')
    expect(screen.getByLabelText(/^uf/i)).toHaveValue('SP')
  })

  it('saves the changes, shows a toast and goes back to the list', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.put(`${BASE_URL}/guests/guest-1`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 'guest-1', ...body })
      })
    )
    const user = renderPage()
    const name = await screen.findByDisplayValue('Maria Silva')

    await user.clear(name)
    await user.type(name, 'Maria Silva Santos')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(await screen.findByText(/hóspede atualizado/i)).toBeInTheDocument()
    expect(await screen.findByText('Lista de hóspedes')).toBeInTheDocument()
    expect(body).toMatchObject({ nome_completo: 'Maria Silva Santos' })
    expect(body).not.toHaveProperty('hotel_id')
  })

  it('sends endereco null when every address field is cleared', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.put(`${BASE_URL}/guests/guest-1`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 'guest-1', ...body })
      })
    )
    const user = renderPage()
    await screen.findByDisplayValue('Maria Silva')

    for (const label of [
      /^logradouro/i,
      /^número$/i,
      /^bairro/i,
      /^cidade/i,
      /^uf/i,
      /^cep/i,
      /^país/i,
    ]) {
      await user.clear(screen.getByLabelText(label))
    }
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await screen.findByText('Lista de hóspedes')
    expect(body?.endereco).toBeNull()
  })

  it('shows the API message when the document belongs to another guest', async () => {
    const user = renderPage()
    await screen.findByDisplayValue('Maria Silva')

    await user.click(
      screen.getByRole('combobox', { name: /tipo de documento/i })
    )
    await user.click(await screen.findByRole('option', { name: /passaporte/i }))
    const document = screen.getByLabelText(/número do documento/i)
    await user.clear(document)
    await user.type(document, 'AB123456')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    expect(
      await screen.findByText(GUEST_DOCUMENT_CONFLICT_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.queryByText('Lista de hóspedes')).not.toBeInTheDocument()
  })

  it('shows not found for a guest of another hotel', async () => {
    renderPage(OTHER_HOTEL_GUEST_ID)

    expect(await screen.findByText(GUEST_NOT_FOUND_MESSAGE)).toBeInTheDocument()
    expect(screen.queryByDisplayValue('Hóspede Outro Hotel')).toBeNull()
  })

  it('shows the saved phone and CEP formatted (CA22)', async () => {
    renderPage()
    await screen.findByDisplayValue('Maria Silva')

    expect(screen.getByLabelText(/^telefone/i)).toHaveValue('(11) 99999-0001')
    expect(screen.getByLabelText(/^cep/i)).toHaveValue('01001-000')
  })

  it('sends the unchanged formatted phone and CEP back as digits (CA20)', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.put(`${BASE_URL}/guests/guest-1`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 'guest-1', ...body })
      })
    )
    const user = renderPage()
    await screen.findByDisplayValue('Maria Silva')

    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await screen.findByText('Lista de hóspedes')
    expect(body?.telefone).toBe('11999990001')
    expect(body?.endereco).toMatchObject({ cep: '01001000' })
  })

  it('opens without a CEP lookup and sends estrangeiro and cmun back unchanged (CA12)', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.put(`${BASE_URL}/guests/guest-1`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 'guest-1', ...body })
      })
    )
    const user = renderPage()
    await screen.findByDisplayValue('Maria Silva')

    expect(
      screen.getByRole('checkbox', { name: 'Estrangeiro' })
    ).not.toBeChecked()
    expect(cep_lookup_requests).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await screen.findByText('Lista de hóspedes')
    expect(body?.endereco).toMatchObject({
      cep: '01001000',
      estrangeiro: false,
      cmun: '3550308',
    })
    expect(cep_lookup_requests).toHaveLength(0)
  })

  it('sends cmun null after the city is edited (CA14)', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.put(`${BASE_URL}/guests/guest-1`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 'guest-1', ...body })
      })
    )
    const user = renderPage()
    await screen.findByDisplayValue('Maria Silva')

    await user.clear(screen.getByLabelText(/^cidade/i))
    await user.type(screen.getByLabelText(/^cidade/i), 'Guarulhos')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await screen.findByText('Lista de hóspedes')
    expect(body?.endereco).toMatchObject({ cidade: 'Guarulhos', cmun: null })
  })
})
