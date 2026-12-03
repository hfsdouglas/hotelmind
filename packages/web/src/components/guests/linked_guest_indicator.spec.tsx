import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LinkedGuestIndicator } from './linked_guest_indicator'

describe('LinkedGuestIndicator (RF04)', () => {
  it('shows "Cadastro vinculado: <nome>" for a linked guest', () => {
    render(
      <LinkedGuestIndicator
        guest={{ id: 'guest-1', nome_completo: 'Maria Silva' }}
        onUnlink={vi.fn()}
      />
    )

    expect(
      screen.getByText(/cadastro vinculado: maria silva/i)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /desvincular/i })
    ).toBeInTheDocument()
  })

  it('calls onUnlink when "Desvincular" is clicked', async () => {
    const onUnlink = vi.fn()
    const user = userEvent.setup()
    render(
      <LinkedGuestIndicator
        guest={{ id: 'guest-1', nome_completo: 'Maria Silva' }}
        onUnlink={onUnlink}
      />
    )

    await user.click(screen.getByRole('button', { name: /desvincular/i }))

    expect(onUnlink).toHaveBeenCalledTimes(1)
  })

  it('renders nothing without a linked guest', () => {
    const { container } = render(
      <LinkedGuestIndicator guest={null} onUnlink={vi.fn()} />
    )

    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByText(/cadastro vinculado/i)).not.toBeInTheDocument()
  })
})
