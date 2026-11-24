import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { perfil_fixture } from '@/mocks/perfil/perfil_handlers'
import { server } from '@/mocks/server'
import { stub_image_loaded } from '@/tests/utils/stub_image_loaded'
import { SidebarAvatarLink } from './sidebar_avatar_link'

const AVATAR = 'data:image/png;base64,AAAA'

function renderLink(onNavigate = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SidebarAvatarLink nomeCompleto="Test User" onNavigate={onNavigate} />
      </MemoryRouter>
    </QueryClientProvider>
  )
  return { onNavigate }
}

describe('SidebarAvatarLink', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('renders a link "Editar meu perfil" to /perfil', () => {
    renderLink()

    const link = screen.getByRole('link', { name: 'Editar meu perfil' })
    expect(link).toHaveAttribute('href', '/perfil')
  })

  it('shows the initials when the perfil has no avatar', async () => {
    renderLink()

    expect(await screen.findByText('TU')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows the saved photo when the perfil query returns an avatar', async () => {
    stub_image_loaded()
    server.use(
      http.get('http://localhost:3000/perfil', () =>
        HttpResponse.json({ ...perfil_fixture, avatar: AVATAR })
      )
    )
    renderLink()

    const link = screen.getByRole('link', { name: 'Editar meu perfil' })
    await vi.waitFor(() =>
      expect(link.querySelector('img')).toHaveAttribute('src', AVATAR)
    )
  })

  it('contains a decorative edit icon overlay', () => {
    renderLink()

    const link = screen.getByRole('link', { name: 'Editar meu perfil' })
    const overlay = link.querySelector('[data-slot="avatar-edit-overlay"]')
    expect(overlay).not.toBeNull()
    expect(overlay).toHaveAttribute('aria-hidden', 'true')
  })

  it('calls onNavigate when clicked', async () => {
    const { onNavigate } = renderLink()

    await userEvent.click(
      screen.getByRole('link', { name: 'Editar meu perfil' })
    )

    expect(onNavigate).toHaveBeenCalledTimes(1)
  })
})
