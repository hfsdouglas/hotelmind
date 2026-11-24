import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { orcamento_pendente_fixture } from '@/mocks/orcamentos/orcamentos_handlers'
import { server } from '@/mocks/server'
import { useQuartosDisponiveisOrcamento } from './use_quartos_disponiveis_orcamento'

const BASE_URL = 'http://localhost:3000'

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('useQuartosDisponiveisOrcamento', () => {
  it('retorna somente as suítes livres da categoria do orçamento', async () => {
    const { result } = renderHook(
      () => useQuartosDisponiveisOrcamento(orcamento_pendente_fixture),
      { wrapper }
    )

    await waitFor(() => expect(result.current.data).toBeDefined())

    expect(result.current.data?.map(q => q.identificacao)).toEqual([
      '101',
      '102',
    ])
    expect(result.current.data?.every(q => q.categoria_id === 'cat-luxo')).toBe(
      true
    )
  })

  it('consulta a disponibilidade com período, regime, pessoas e parceiro do orçamento', async () => {
    let params: URLSearchParams | undefined
    server.use(
      http.get(`${BASE_URL}/reservas/disponibilidade`, ({ request }) => {
        params = new URL(request.url).searchParams
        return HttpResponse.json([])
      })
    )
    const orcamento = {
      ...orcamento_pendente_fixture,
      parceiro_id: 'parceiro-1',
    }

    renderHook(() => useQuartosDisponiveisOrcamento(orcamento), { wrapper })

    await waitFor(() => expect(params).toBeDefined())
    expect(params?.get('check_in')).toBe(orcamento.check_in)
    expect(params?.get('check_out')).toBe(orcamento.check_out)
    expect(params?.get('regime_alimentacao_id')).toBe(
      orcamento.regime_alimentacao_id
    )
    expect(params?.get('pessoas')).toBe('3')
    expect(params?.get('parceiro_id')).toBe('parceiro-1')
  })

  it('não consulta a disponibilidade quando não há orçamento', async () => {
    let chamadas = 0
    server.use(
      http.get(`${BASE_URL}/reservas/disponibilidade`, () => {
        chamadas += 1
        return HttpResponse.json([])
      })
    )

    const { result } = renderHook(() => useQuartosDisponiveisOrcamento(null), {
      wrapper,
    })

    await new Promise(resolve => setTimeout(resolve, 50))
    expect(chamadas).toBe(0)
    expect(result.current.data).toBeUndefined()
  })
})
