import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SidebarUserCard } from './sidebar_user_card'

function renderCard(onSelect = vi.fn(), collapsed = false, action?: ReactNode) {
  render(
    <SidebarUserCard
      name="Maria Souza"
      secondary="Hotel Luxo"
      collapsed={collapsed}
      action={action}
      items={[
        { id: 'tema', label: 'Modo escuro', onSelect },
        {
          id: 'sair',
          label: 'Sair',
          icon: LogOut,
          destructive: true,
          onSelect,
        },
      ]}
    />
  )
  return onSelect
}

describe('SidebarUserCard', () => {
  it('shows the name, secondary line and initials', () => {
    renderCard()

    expect(screen.getByText('Maria Souza')).toBeInTheDocument()
    expect(screen.getByText('Hotel Luxo')).toBeInTheDocument()
    expect(screen.getByText('MS')).toBeInTheDocument()
  })

  it('renders the avatar with the on_primary ring tone', () => {
    renderCard()

    expect(
      screen.getByText('MS').closest('[data-slot="avatar"]')
    ).toHaveAttribute('data-tone', 'on_primary')
  })

  it('opens the menu by click and runs onSelect', async () => {
    const user = userEvent.setup()
    const onSelect = renderCard()

    await user.click(screen.getByRole('button', { name: /Maria Souza/ }))
    await user.click(
      await screen.findByRole('menuitem', { name: 'Modo escuro' })
    )

    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('opens the menu by keyboard', async () => {
    const user = userEvent.setup()
    const onSelect = renderCard()

    screen.getByRole('button', { name: /Maria Souza/ }).focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('menu')
    await user.keyboard('{ArrowDown}{Enter}')

    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('marks the destructive item', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(screen.getByRole('button', { name: /Maria Souza/ }))

    expect(
      await screen.findByRole('menuitem', { name: 'Sair' })
    ).toHaveAttribute('data-variant', 'destructive')
  })

  it('renders the action slot beside the trigger, not inside it', () => {
    renderCard(vi.fn(), false, <button type="button">Notificações</button>)

    const action = screen.getByRole('button', { name: 'Notificações' })
    const trigger = screen.getByRole('button', { name: /Maria Souza/ })
    expect(trigger).not.toContainElement(action)
  })

  it('uses a dark filled card with no border and no hover state', () => {
    renderCard()

    const trigger = screen.getByRole('button', { name: /Maria Souza/ })
    const card = trigger.parentElement as HTMLElement
    expect(card).toHaveClass('bg-sidebar-resource')
    expect(card.className).not.toMatch(/\bborder\b/)
    expect(card.className).not.toContain('dark:bg-sidebar-accent')
    expect(trigger.className).not.toContain('hover:')
  })

  it('renders nothing when the sidebar is collapsed', () => {
    renderCard(vi.fn(), true, <button type="button">Notificações</button>)

    expect(screen.queryByText('Maria Souza')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
