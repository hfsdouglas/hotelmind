import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { Toaster } from 'sonner'
import { describe, expect, it, vi } from 'vitest'
import {
  guest_linked_message,
  LINKED_GUEST_ID,
} from '@/mocks/guests/guests_handlers'
import { server } from '@/mocks/server'
import { DeleteGuestDialog } from './delete_guest_dialog'

const BASE_URL = 'http://localhost:3000'

function renderDialog(guest: { id: string; nome_completo: string }) {
  const onClose = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <DeleteGuestDialog guest={guest} onClose={onClose} />
    </QueryClientProvider>
  )
  return { onClose, user: userEvent.setup() }
}

describe('DeleteGuestDialog', () => {
  it('asks for confirmation naming the guest', () => {
    renderDialog({ id: 'guest-2', nome_completo: 'João Souza' })

    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent(/excluir hóspede/i)
    expect(dialog).toHaveTextContent('João Souza')
  })

  it('deletes the guest, shows a success toast and closes', async () => {
    let deleted_id: string | undefined
    server.use(
      http.delete(`${BASE_URL}/guests/:id`, ({ params }) => {
        deleted_id = String(params.id)
        return new HttpResponse(null, { status: 204 })
      })
    )
    const { onClose, user } = renderDialog({
      id: 'guest-2',
      nome_completo: 'João Souza',
    })

    await user.click(screen.getByRole('button', { name: /^excluir$/i }))

    expect(await screen.findByText(/hóspede excluído/i)).toBeInTheDocument()
    expect(deleted_id).toBe('guest-2')
    expect(onClose).toHaveBeenCalled()
  })

  it('shows the API message when the guest is linked to reservations', async () => {
    const { user } = renderDialog({
      id: LINKED_GUEST_ID,
      nome_completo: 'Carlos Pereira',
    })

    await user.click(screen.getByRole('button', { name: /^excluir$/i }))

    expect(await screen.findByText(guest_linked_message(2))).toBeInTheDocument()
    expect(screen.queryByText(/hóspede excluído/i)).not.toBeInTheDocument()
  })

  it('cancels without calling the API', async () => {
    const delete_spy = vi.fn()
    server.use(
      http.delete(`${BASE_URL}/guests/:id`, () => {
        delete_spy()
        return new HttpResponse(null, { status: 204 })
      })
    )
    const { onClose, user } = renderDialog({
      id: 'guest-2',
      nome_completo: 'João Souza',
    })

    await user.click(screen.getByRole('button', { name: /cancelar/i }))

    expect(onClose).toHaveBeenCalled()
    expect(delete_spy).not.toHaveBeenCalled()
  })

  it('disables the confirmation while the deletion is pending', async () => {
    let release: () => void = () => {}
    server.use(
      http.delete(
        `${BASE_URL}/guests/:id`,
        () =>
          new Promise<Response>(resolve => {
            release = () => resolve(new HttpResponse(null, { status: 204 }))
          })
      )
    )
    const { user } = renderDialog({
      id: 'guest-2',
      nome_completo: 'João Souza',
    })

    await user.click(screen.getByRole('button', { name: /^excluir$/i }))

    expect(
      await screen.findByRole('button', { name: /excluindo|excluir/i })
    ).toBeDisabled()
    release()
  })
})
