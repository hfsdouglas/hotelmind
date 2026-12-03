import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lookup_cep, lookup_public_cep } from '@/api/ceps.service'
import {
  CEP_FOUND,
  CEP_NOT_FOUND,
  CEP_SYSTEM_FALLBACK,
  CEP_UNAVAILABLE,
  cep_found_fixture,
  cep_lookup_requests,
  cep_system_fixture,
} from '@/mocks/ceps/ceps_handlers'
import { TOKEN_FNRH_VALIDO } from '@/mocks/fnrh/fnrh_handlers'
import { server } from '@/mocks/server'
import { useCepLookup } from './use_cep_lookup'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const UNAVAILABLE_TOAST =
  'Serviço de consulta de endereços indisponível no momento'
const NOT_FOUND_TOAST = 'CEP não encontrado. Preencha o endereço manualmente.'

// No `retry: false` here on purpose: the hook itself must disable retries.
function make_wrapper() {
  const client = new QueryClient()
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

function render_lookup(fetcher = lookup_cep) {
  return renderHook(() => useCepLookup(fetcher), { wrapper: make_wrapper() })
}

describe('useCepLookup', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the address found for the CEP', async () => {
    const { result } = render_lookup()

    let found: Awaited<ReturnType<typeof result.current.lookup>> = null
    await act(async () => {
      found = await result.current.lookup(CEP_FOUND)
    })

    expect(found).toEqual(cep_found_fixture)
    expect(cep_lookup_requests).toEqual([CEP_FOUND])
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  it('returns a fallback address (source "system") without any toast (CA05)', async () => {
    const { result } = render_lookup()

    let found: unknown = null
    await act(async () => {
      found = await result.current.lookup(CEP_SYSTEM_FALLBACK)
    })

    expect(found).toEqual(cep_system_fixture)
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  it('does not request the same CEP twice in the session (RNF03)', async () => {
    const { result } = render_lookup()

    await act(async () => {
      await result.current.lookup(CEP_FOUND)
    })
    let second: Awaited<ReturnType<typeof result.current.lookup>> = null
    await act(async () => {
      second = await result.current.lookup(CEP_FOUND)
    })

    expect(second).toEqual(cep_found_fixture)
    expect(cep_lookup_requests).toHaveLength(1)
  })

  it('returns null and shows the not-found warning on 404 (RF10)', async () => {
    const { result } = render_lookup()

    let found: unknown = 'unset'
    await act(async () => {
      found = await result.current.lookup(CEP_NOT_FOUND)
    })

    expect(found).toBeNull()
    expect(toast.warning).toHaveBeenCalledWith(NOT_FOUND_TOAST)
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('returns null and shows the unavailable error on 503 without retrying (RF09, RNF03)', async () => {
    const { result } = render_lookup()

    let found: unknown = 'unset'
    await act(async () => {
      found = await result.current.lookup(CEP_UNAVAILABLE)
    })

    expect(found).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(UNAVAILABLE_TOAST)
    expect(cep_lookup_requests).toEqual([CEP_UNAVAILABLE])
  })

  it('returns null and shows the unavailable error on a network error (RF09)', async () => {
    server.use(
      http.get('http://localhost:3000/ceps/:cep', () => HttpResponse.error())
    )
    const { result } = render_lookup()

    let found: unknown = 'unset'
    await act(async () => {
      found = await result.current.lookup(CEP_FOUND)
    })

    expect(found).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(UNAVAILABLE_TOAST)
  })

  it('reports isLoading while the request is pending', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    server.use(
      http.get('http://localhost:3000/ceps/:cep', async () => {
        await gate
        return HttpResponse.json(cep_found_fixture)
      })
    )
    const { result } = render_lookup()
    expect(result.current.isLoading).toBe(false)

    let pending: Promise<unknown> = Promise.resolve()
    act(() => {
      pending = result.current.lookup(CEP_FOUND)
    })

    await waitFor(() => expect(result.current.isLoading).toBe(true))
    release()
    await act(async () => {
      await pending
    })
    expect(result.current.isLoading).toBe(false)
  })

  it('works with the public FNRH fetcher (token route)', async () => {
    const { result } = render_lookup(cep =>
      lookup_public_cep(TOKEN_FNRH_VALIDO, cep)
    )

    let found: unknown = null
    await act(async () => {
      found = await result.current.lookup(CEP_FOUND)
    })

    expect(found).toEqual(cep_found_fixture)
    expect(cep_lookup_requests).toEqual([CEP_FOUND])
  })
})
