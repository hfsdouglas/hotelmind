import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { perfil_fixture } from '@/mocks/perfil/perfil_handlers'
import { server } from '@/mocks/server'
import { useAtualizarPerfil, usePerfil } from './use_perfil'

const AVATAR = 'data:image/png;base64,AAAA'

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(
    () => ({ perfil: usePerfil(), atualizar: useAtualizarPerfil() }),
    { wrapper }
  )
}

describe('usePerfil', () => {
  it('resolves to the perfil of the session user', async () => {
    const { result } = setup()

    await waitFor(() => expect(result.current.perfil.isSuccess).toBe(true))
    expect(result.current.perfil.data).toEqual(perfil_fixture)
  })
})

describe('useAtualizarPerfil', () => {
  it('updates the perfil cache so usePerfil returns the new avatar without refetch', async () => {
    let gets = 0
    server.use(
      http.get('http://localhost:3000/perfil', () => {
        gets += 1
        return HttpResponse.json(perfil_fixture)
      })
    )
    const { result } = setup()
    await waitFor(() => expect(result.current.perfil.isSuccess).toBe(true))

    result.current.atualizar.mutate({ avatar: AVATAR })

    await waitFor(() => expect(result.current.perfil.data?.avatar).toBe(AVATAR))
    expect(gets).toBe(1)
  })

  it('exposes the server message on 422', async () => {
    const { result } = setup()

    result.current.atualizar.mutate({
      senha_atual: 'senha-errada',
      nova_senha: 'NovaSenha123',
      confirmacao_nova_senha: 'NovaSenha123',
    })

    await waitFor(() => expect(result.current.atualizar.isError).toBe(true))
    const error = result.current.atualizar.error as {
      response?: { status: number; data: { message: string } }
    }
    expect(error.response?.status).toBe(422)
    expect(error.response?.data.message).toBe('Senha atual incorreta.')
  })
})
