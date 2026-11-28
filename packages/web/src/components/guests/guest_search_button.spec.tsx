import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { GuestSearchButton } from './guest_search_button'

function render_button() {
  const onSelect = vi.fn()
  const user = userEvent.setup()
  render_with_providers(<GuestSearchButton onSelect={onSelect} />)
  return { onSelect, user }
}

describe('GuestSearchButton (RF01, CA01)', () => {
  it('renders the magnifier button with an accessible name', () => {
    render_button()

    expect(
      screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
    ).toBeInTheDocument()
  })

  it('is a non-submit button so it never submits the surrounding form', () => {
    render_button()

    expect(
      screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
    ).toHaveAttribute('type', 'button')
  })

  it('opens the "Buscar hóspede" dialog on click', async () => {
    const { user } = render_button()

    await user.click(
      screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
    )

    const dialog = await screen.findByRole('dialog', {
      name: /buscar hóspede/i,
    })
    expect(dialog).toBeInTheDocument()
  })

  it('forwards the selected guest and closes the dialog', async () => {
    const { onSelect, user } = render_button()
    await user.click(
      screen.getByRole('button', { name: 'Buscar hóspede cadastrado' })
    )
    const dialog = await screen.findByRole('dialog', {
      name: /buscar hóspede/i,
    })

    await user.type(
      within(dialog).getByLabelText(/nome, telefone, cpf ou e-mail/i),
      'maria'
    )
    await user.click(
      await within(dialog).findByRole('button', { name: /selecionar/i })
    )

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'guest-1', nome_completo: 'Maria Silva' })
    )
    expect(
      screen.queryByRole('dialog', { name: /buscar hóspede/i })
    ).not.toBeInTheDocument()
  })
})
