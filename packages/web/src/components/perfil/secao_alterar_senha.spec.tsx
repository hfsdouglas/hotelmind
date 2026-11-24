import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext } from '@/contexts/auth_context'
import { SecaoAlterarSenha } from './secao_alterar_senha'

function Wrapper() {
  const form = useForm({
    defaultValues: {
      avatar: null,
      senha_atual: '',
      nova_senha: '',
      confirmacao_nova_senha: '',
    },
  })
  return (
    <FormProvider {...form}>
      <SecaoAlterarSenha />
    </FormProvider>
  )
}

function renderSecao(suporte?: { administrador_nome: string }) {
  return render(
    <AuthContext.Provider
      value={{
        session: {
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
          rotas: [],
          suporte,
        },
        setSession: vi.fn(),
        clearSession: vi.fn(),
        isAuthenticated: true,
      }}
    >
      <Wrapper />
    </AuthContext.Provider>
  )
}

const LABELS = ['Senha atual', 'Nova senha', 'Confirmar nova senha']

describe('SecaoAlterarSenha', () => {
  it('renders three masked, enabled password inputs', () => {
    renderSecao()

    expect(screen.getByText('Alterar senha')).toBeInTheDocument()
    for (const label of LABELS) {
      const field = screen.getByLabelText(label)
      expect(field).toHaveAttribute('type', 'password')
      expect(field).toBeEnabled()
    }
    expect(
      screen.queryByText(
        'A senha não pode ser alterada durante uma sessão de suporte.'
      )
    ).not.toBeInTheDocument()
  })

  it('disables the inputs and warns during a support session', () => {
    renderSecao({ administrador_nome: 'Admin Plataforma' })

    for (const label of LABELS) {
      expect(screen.getByLabelText(label)).toBeDisabled()
    }
    expect(
      screen.getByText(
        'A senha não pode ser alterada durante uma sessão de suporte.'
      )
    ).toBeInTheDocument()
  })
})
