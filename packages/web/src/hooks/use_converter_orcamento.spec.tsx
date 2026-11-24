import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  orcamento_pendente_fixture,
  reserva_convertida_fixture,
} from '@/mocks/orcamentos/orcamentos_handlers'
import { QUARTO_101_ID } from '@/mocks/quartos/quartos_handlers'
import { server } from '@/mocks/server'
import { useConverterOrcamento } from './use_converter_orcamento'

const BASE_URL = 'http://localhost:3000'

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useConverterOrcamento(), { wrapper })
  return { ...hook, invalidate }
}

function foi_invalidada(
  invalidate: ReturnType<typeof setup>['invalidate'],
  raiz: string
) {
  return invalidate.mock.calls.some(([filters]) => {
    const key = filters?.queryKey as readonly string[] | undefined
    return key?.[0] === raiz
  })
}

describe('useConverterOrcamento', () => {
  it('envia { quarto_id } para /orcamentos/:id/converter e resolve com a reserva', async () => {
    let corpo: unknown
    let id_chamado: string | readonly string[] | undefined
    server.use(
      http.post(
        `${BASE_URL}/orcamentos/:id/converter`,
        async ({ request, params }) => {
          corpo = await request.json()
          id_chamado = params.id
          return HttpResponse.json(reserva_convertida_fixture, { status: 201 })
        }
      )
    )
    const { result } = setup()

    let reserva: unknown
    await act(async () => {
      reserva = await result.current.mutateAsync({
        id: orcamento_pendente_fixture.id,
        quarto_id: QUARTO_101_ID,
      })
    })

    expect(corpo).toEqual({ quarto_id: QUARTO_101_ID })
    expect(id_chamado).toBe(orcamento_pendente_fixture.id)
    expect(reserva).toMatchObject({ codigo: 'RES-0042' })
  })

  it('invalida as consultas de orçamentos e reservas após o sucesso', async () => {
    const { result, invalidate } = setup()

    await act(async () => {
      await result.current.mutateAsync({
        id: orcamento_pendente_fixture.id,
        quarto_id: QUARTO_101_ID,
      })
    })

    await waitFor(() => {
      expect(foi_invalidada(invalidate, 'orcamentos')).toBe(true)
      expect(foi_invalidada(invalidate, 'reservas')).toBe(true)
    })
  })
})
