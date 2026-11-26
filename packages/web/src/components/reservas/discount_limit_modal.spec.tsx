import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import {
  DISCOUNT_AUTHORIZATION_TOKEN,
  VALID_MASTER_PASSWORD,
} from '@/mocks/auth/discount_authorization_handlers'
import { server } from '@/mocks/server'
import { MASTER_OTHER_HOTEL_NAME } from '@/mocks/usuarios/usuarios_handlers'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { DiscountLimitModal } from './discount_limit_modal'

const BASE_URL = 'http://localhost:3000'

function make_props(
  overrides: Partial<React.ComponentProps<typeof DiscountLimitModal>> = {}
) {
  return {
    open: true,
    limit: 10,
    discount: 25,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  }
}

async function choose_master(
  user: ReturnType<typeof userEvent.setup>,
  nome = 'Maria Gerente'
) {
  await user.click(screen.getByRole('combobox', { name: /usuário master/i }))
  await user.click(await screen.findByRole('option', { name: nome }))
}

async function authorize(
  user: ReturnType<typeof userEvent.setup>,
  password: string
) {
  await choose_master(user)
  await user.type(screen.getByLabelText(/senha/i), password)
  await user.click(screen.getByRole('button', { name: 'Confirmar' }))
}

describe('DiscountLimitModal', () => {
  it('renders nothing when closed', () => {
    render_with_providers(
      <DiscountLimitModal {...make_props({ open: false })} />
    )

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('explains the user limit and the typed discount', async () => {
    render_with_providers(<DiscountLimitModal {...make_props()} />)

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/10%/)).toBeInTheDocument()
    expect(within(dialog).getByText(/25%/)).toBeInTheDocument()
  })

  it('lists only the masters of the hotel returned by the API in the select', async () => {
    const user = userEvent.setup()
    render_with_providers(<DiscountLimitModal {...make_props()} />)

    await user.click(
      await screen.findByRole('combobox', { name: /usuário master/i })
    )

    const options = (await screen.findAllByRole('option')).map(
      o => o.textContent
    )
    expect(options).toEqual(['Maria Gerente', 'Carlos Diretor'])
    expect(options).not.toContain(MASTER_OTHER_HOTEL_NAME)
  })

  it('renders a password input', async () => {
    render_with_providers(<DiscountLimitModal {...make_props()} />)

    const password = await screen.findByLabelText(/senha/i)
    expect(password).toHaveAttribute('type', 'password')
  })

  it('keeps Confirmar disabled until a master is chosen and a password is typed', async () => {
    const user = userEvent.setup()
    render_with_providers(<DiscountLimitModal {...make_props()} />)
    const confirm_button = await screen.findByRole('button', {
      name: 'Confirmar',
    })
    expect(confirm_button).toBeDisabled()

    await choose_master(user)
    expect(confirm_button).toBeDisabled()

    await user.type(screen.getByLabelText(/senha/i), 'qualquer')
    expect(confirm_button).toBeEnabled()
  })

  it('calls onConfirm with the authorization token when the password is correct', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()
    render_with_providers(<DiscountLimitModal {...make_props({ onConfirm })} />)
    await screen.findByRole('combobox', { name: /usuário master/i })

    await authorize(user, VALID_MASTER_PASSWORD)

    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith(DISCOUNT_AUTHORIZATION_TOKEN)
    )
  })

  it('sends the chosen master id and the typed password to the API', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(
        `${BASE_URL}/auth/discount-authorizations`,
        async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json({
            token: 'tok',
            expires_at: '2099-01-01T00:00:00.000Z',
          })
        }
      )
    )
    const user = userEvent.setup()
    render_with_providers(<DiscountLimitModal {...make_props()} />)
    await screen.findByRole('combobox', { name: /usuário master/i })

    await authorize(user, 'minha-senha')

    await waitFor(() =>
      expect(body).toEqual({
        master_user_id: '00000000-0000-4000-8000-0000000000b1',
        password: 'minha-senha',
      })
    )
  })

  it('stays open with an error message and does not confirm on a wrong password', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()
    render_with_providers(<DiscountLimitModal {...make_props({ onConfirm })} />)
    await screen.findByRole('combobox', { name: /usuário master/i })

    await authorize(user, 'senha-errada')

    expect(await screen.findByText(/senha inválida/i)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('shows "Nenhum usuário master disponível" and disables Confirmar when there are no masters', async () => {
    server.use(
      http.get(`${BASE_URL}/usuarios/masters`, () =>
        HttpResponse.json({ data: [] })
      )
    )
    render_with_providers(<DiscountLimitModal {...make_props()} />)

    expect(
      await screen.findByText('Nenhum usuário master disponível')
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled()
  })

  it('calls onCancel when Cancelar is clicked', async () => {
    const onCancel = vi.fn()
    const user = userEvent.setup()
    render_with_providers(<DiscountLimitModal {...make_props({ onCancel })} />)

    await user.click(await screen.findByRole('button', { name: 'Cancelar' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('calls onCancel when the dialog is dismissed with Escape', async () => {
    const onCancel = vi.fn()
    const user = userEvent.setup()
    render_with_providers(<DiscountLimitModal {...make_props({ onCancel })} />)
    await screen.findByRole('dialog')

    await user.keyboard('{Escape}')

    expect(onCancel).toHaveBeenCalled()
  })
})
