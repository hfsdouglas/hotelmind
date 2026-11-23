import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '@/contexts/auth_context'
import { ImpressaoLayout } from './impressao'

const STORAGE_KEY = 'hotelmind:session'

const session = {
  user: {
    id: 'user-1',
    nome_completo: 'Test User',
    email: 'test@example.com',
    hotel_id: 'hotel-1',
    grupos_ids: null,
  },
  hotel: {
    id: 'hotel-1',
    nome_hotel: 'Hotel Teste',
    nome_fantasia: 'Hotel Teste',
    cnpj: '00.000.000/0001-00',
  },
  rotas: [],
}

function render_layout() {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/impressao']}>
        <Routes>
          <Route path="/login" element={<div>Tela de Login</div>} />
          <Route element={<ImpressaoLayout />}>
            <Route
              path="/impressao"
              element={<div>Conteúdo da impressão</div>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  )
}

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

describe('ImpressaoLayout', () => {
  it('renders the child route without sidebar or navbar when authenticated', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))

    render_layout()

    expect(screen.getByText('Conteúdo da impressão')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('redirects to /login when there is no session', () => {
    render_layout()

    expect(screen.getByText('Tela de Login')).toBeInTheDocument()
    expect(screen.queryByText('Conteúdo da impressão')).toBeNull()
  })
})
