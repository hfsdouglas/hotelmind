import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { NotificationsDropdown } from './notifications_dropdown'

describe('NotificationsDropdown', () => {
  it('toggles notifications panel on button click', async () => {
    const user = userEvent.setup()
    render(<NotificationsDropdown />)

    const button = screen.getByRole('button', { name: 'Notificações' })
    expect(screen.queryByText('Nenhuma notificação.')).not.toBeInTheDocument()

    await user.click(button)
    expect(screen.getByText('Nenhuma notificação.')).toBeInTheDocument()

    await user.click(button)
    expect(screen.queryByText('Nenhuma notificação.')).not.toBeInTheDocument()
  })

  it('closes the panel with Esc', async () => {
    const user = userEvent.setup()
    render(<NotificationsDropdown />)

    await user.click(screen.getByRole('button', { name: 'Notificações' }))
    expect(screen.getByText('Nenhuma notificação.')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByText('Nenhuma notificação.')).not.toBeInTheDocument()
  })

  it('announces the unread count in the accessible name', () => {
    render(<NotificationsDropdown count={4} />)

    expect(
      screen.getByRole('button', { name: /Notificações.*4 não lidas/ })
    ).toBeInTheDocument()
  })

  it('renders the sidebar variant as an icon-only button with a hidden label', () => {
    render(<NotificationsDropdown variant="sidebar" />)

    const button = screen.getByRole('button', { name: 'Notificações' })
    expect(button).toHaveTextContent('Notificações')
    expect(screen.getByText('Notificações')).toHaveClass('sr-only')
  })

  it('shows the unread counter badge in the sidebar variant', () => {
    render(<NotificationsDropdown variant="sidebar" count={4} />)

    expect(screen.getByText('4')).toBeInTheDocument()
  })

  it('caps the counter at 99+', () => {
    render(<NotificationsDropdown variant="sidebar" count={120} />)

    expect(screen.getByText('99+')).toBeInTheDocument()
  })

  it('hides the counter badge when there is no count', () => {
    render(<NotificationsDropdown variant="sidebar" />)

    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })
})
