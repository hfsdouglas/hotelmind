import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext } from '@/contexts/auth_context'
import { PerfilPage } from './index'

function make_session(rotas: never[] = []) {
  return {
    user: {
      id: 'user-1',
      nome_completo: 'Test User',
      email: 'test@example.com',
      hotel_id: 'hotel-1',
    },
    hotel: {
      id: 'hotel-1',
      nome_hotel: 'Hotel Teste LTDA',
      nome_fantasia: 'Hotel Teste',
      cnpj: '00000000000191',
    },
    rotas,
  }
}

function LocationProbe() {
  return <span data-testid="pathname">{useLocation().pathname}</span>
}

function renderPage(session = make_session()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider
        value={{
          session,
          setSession: vi.fn(),
          clearSession: vi.fn(),
          isAuthenticated: true,
        }}
      >
        <MemoryRouter initialEntries={['/', '/perfil']} initialIndex={1}>
          <Routes>
            <Route path="/perfil" element={<PerfilPage />} />
            <Route path="/" element={<span>Inicio</span>} />
          </Routes>
          <LocationProbe />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  )
}

describe('PerfilPage', () => {
  it('shows the heading, read-only identity and both blocks', async () => {
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Meu perfil' })
    ).toBeInTheDocument()
    expect(await screen.findByText('Test User')).toBeInTheDocument()
    expect(screen.getByText('test@example.com')).toBeInTheDocument()
    expect(screen.getByText('Foto')).toBeInTheDocument()
    expect(screen.getByText('Alterar senha')).toBeInTheDocument()
  })

  it('does not render the identity as editable inputs', async () => {
    renderPage()

    await screen.findByText('Test User')
    expect(screen.queryByDisplayValue('Test User')).not.toBeInTheDocument()
    expect(
      screen.queryByDisplayValue('test@example.com')
    ).not.toBeInTheDocument()
  })

  it('keeps "Salvar" disabled while nothing changed', async () => {
    renderPage()

    await screen.findByText('Test User')
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()
  })

  it('goes back when "Cancelar" is clicked', async () => {
    renderPage()
    await screen.findByText('Test User')

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.getByTestId('pathname')).toHaveTextContent('/')
    expect(screen.getByText('Inicio')).toBeInTheDocument()
  })

  it('renders even when the session has no menu routes (no permission dependency)', async () => {
    renderPage(make_session([]))

    expect(
      await screen.findByRole('heading', { name: 'Meu perfil' })
    ).toBeInTheDocument()
    expect(await screen.findByText('Test User')).toBeInTheDocument()
  })
})
