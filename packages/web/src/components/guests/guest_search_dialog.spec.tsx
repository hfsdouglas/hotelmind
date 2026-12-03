import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { guest_search_requests } from '@/mocks/guests/guests_handlers'
import { server } from '@/mocks/server'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { GuestSearchDialog } from './guest_search_dialog'

const BASE_URL = 'http://localhost:3000'
const SEARCH_LABEL = /nome, telefone, cpf ou e-mail/i

function render_dialog() {
  const onSelect = vi.fn()
  const onOpenChange = vi.fn()
  const user = userEvent.setup()
  render_with_providers(
    <GuestSearchDialog open onOpenChange={onOpenChange} onSelect={onSelect} />
  )
  const dialog = screen.getByRole('dialog', { name: /buscar hóspede/i })
  const input = within(dialog).getByLabelText(SEARCH_LABEL)
  return { dialog, input, onSelect, onOpenChange, user }
}

describe('GuestSearchDialog (RF02, CA02)', () => {
  it('opens with the "Buscar hóspede" title and a single search input', () => {
    const { dialog } = render_dialog()

    expect(within(dialog).getAllByRole('textbox')).toHaveLength(1)
  })

  it('shows the initial hint before any search', () => {
    const { dialog } = render_dialog()

    expect(within(dialog).getByText(/digite/i)).toBeInTheDocument()
    expect(guest_search_requests).toHaveLength(0)
  })

  it('does not query with less than 2 characters', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const { dialog, input } = render_dialog()
      const user = userEvent.setup({
        advanceTimers: vi.advanceTimersByTime,
      })

      await user.type(input, 'm')
      // Past the 300 ms debounce: still no request.
      await act(() => vi.advanceTimersByTimeAsync(400))

      expect(guest_search_requests).toHaveLength(0)
      expect(within(dialog).getByText(/digite/i)).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('debounces typing into a single request with the final term and limite 10', async () => {
    const { dialog, input, user } = render_dialog()

    await user.type(input, 'maria')

    expect(await within(dialog).findByText('Maria Silva')).toBeInTheDocument()
    expect(guest_search_requests).toHaveLength(1)
    expect(guest_search_requests[0].get('busca')).toBe('maria')
    expect(guest_search_requests[0].get('limite')).toBe('10')
  })

  it('lists name, document, phone and e-mail of each result', async () => {
    const { dialog, input, user } = render_dialog()

    await user.type(input, 'maria')

    expect(await within(dialog).findByText('Maria Silva')).toBeInTheDocument()
    expect(within(dialog).getByText(/529\.?982\.?247-?25/)).toBeInTheDocument()
    expect(within(dialog).getByText(/99999-?0001/)).toBeInTheDocument()
    expect(within(dialog).getByText('maria@example.com')).toBeInTheDocument()
  })

  it.each([
    ['a formatted CPF', '529.982.247-25'],
    ['a formatted phone', '(11) 99999-0001'],
    ['part of the e-mail', 'maria@exa'],
  ])('finds the guest by %s', async (_case, term) => {
    const { dialog, input, user } = render_dialog()

    await user.type(input, term)

    expect(await within(dialog).findByText('Maria Silva')).toBeInTheDocument()
  })

  it('shows "Nenhum hóspede encontrado" without results', async () => {
    const { dialog, input, user } = render_dialog()

    await user.type(input, 'zzzz')

    expect(
      await within(dialog).findByText('Nenhum hóspede encontrado')
    ).toBeInTheDocument()
  })

  it('never lists a guest of another hotel (tenancy)', async () => {
    const { dialog, input, user } = render_dialog()

    await user.type(input, 'Outro Hotel')

    expect(
      await within(dialog).findByText('Nenhum hóspede encontrado')
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByText('Hóspede Outro Hotel')
    ).not.toBeInTheDocument()
  })

  it('shows a loading state while searching', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    server.use(
      http.get(`${BASE_URL}/guests`, async () => {
        await gate
        return HttpResponse.json({
          data: [],
          meta: { pagina: 1, limite: 10, total: 0, ultima_pagina: 1 },
        })
      })
    )
    const { dialog, input, user } = render_dialog()

    await user.type(input, 'maria')

    expect(
      await within(dialog).findByRole('status', { name: /buscando/i })
    ).toBeInTheDocument()
    release()
    expect(
      await within(dialog).findByText('Nenhum hóspede encontrado')
    ).toBeInTheDocument()
  })

  it('shows an error message when the search fails', async () => {
    server.use(
      http.get(`${BASE_URL}/guests`, () =>
        HttpResponse.json({ message: 'Erro' }, { status: 500 })
      )
    )
    const { dialog, input, user } = render_dialog()

    await user.type(input, 'maria')

    expect(
      await within(dialog).findByText(/não foi possível buscar/i)
    ).toBeInTheDocument()
  })

  it('selects a guest: calls onSelect with the guest and closes', async () => {
    const { dialog, input, onSelect, onOpenChange, user } = render_dialog()
    await user.type(input, 'maria')

    await user.click(
      await within(dialog).findByRole('button', { name: /selecionar/i })
    )

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'guest-1',
        nome_completo: 'Maria Silva',
        telefone: '11999990001',
        email: 'maria@example.com',
      })
    )
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('offers one "Selecionar" action per result', async () => {
    const { dialog, input, user } = render_dialog()

    await user.type(input, 'família')

    await within(dialog).findByText('Ana Família')
    expect(
      within(dialog).getAllByRole('button', { name: /selecionar/i })
    ).toHaveLength(2)
  })
})
