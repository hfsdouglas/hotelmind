import type { CnpjLookupResult } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lookup_cnpj } from '@/api/cnpjs.service'
import {
  CNPJ_FOUND,
  CNPJ_INVALID,
  CNPJ_NOT_FOUND,
  CNPJ_UNAVAILABLE,
  cnpj_found_fixture,
  cnpj_lookup_requests,
  reset_cnpj_lookup_requests,
} from '@/mocks/cnpjs/cnpjs_handlers'
import { server } from '@/mocks/server'
import { useCnpjLookup } from './use_cnpj_lookup'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const UNAVAILABLE_TOAST = 'Serviço de consulta de CNPJ indisponível no momento'
const NOT_FOUND_TOAST = 'CNPJ não encontrado. Preencha os dados manualmente.'
const INVALID_TOAST = 'CNPJ inválido.'

// No `retry: false` here on purpose: the hook itself must disable retries.
function make_wrapper() {
  const client = new QueryClient()
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

function render_lookup() {
  return renderHook(() => useCnpjLookup(lookup_cnpj), {
    wrapper: make_wrapper(),
  })
}

async function run_lookup(
  lookup: (cnpj: string) => Promise<CnpjLookupResult | null>,
  cnpj: string
) {
  let found: CnpjLookupResult | null | 'unset' = 'unset'
  await act(async () => {
    found = await lookup(cnpj)
  })
  return found
}

describe('useCnpjLookup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reset_cnpj_lookup_requests()
  })

  it('returns the company found for the CNPJ without any toast', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result.current.lookup, CNPJ_FOUND)

    expect(found).toEqual(cnpj_found_fixture)
    expect(cnpj_lookup_requests).toEqual([CNPJ_FOUND])
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  it('requests the digits when given a masked CNPJ', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result.current.lookup, '19.131.243/0001-97')

    expect(found).toEqual(cnpj_found_fixture)
    expect(cnpj_lookup_requests).toEqual([CNPJ_FOUND])
  })

  it('does not request the same CNPJ twice after a success (RNF04)', async () => {
    const { result } = render_lookup()

    await run_lookup(result.current.lookup, CNPJ_FOUND)
    const second = await run_lookup(result.current.lookup, CNPJ_FOUND)

    expect(second).toEqual(cnpj_found_fixture)
    expect(cnpj_lookup_requests).toHaveLength(1)
  })

  it('returns null and shows the not-found warning on 404 (RF08)', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result.current.lookup, CNPJ_NOT_FOUND)

    expect(found).toBeNull()
    expect(toast.warning).toHaveBeenCalledWith(NOT_FOUND_TOAST)
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('returns null and shows the invalid warning on 400 (RF08)', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result.current.lookup, CNPJ_INVALID)

    expect(found).toBeNull()
    expect(toast.warning).toHaveBeenCalledWith(INVALID_TOAST)
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('returns null and shows the unavailable error on 503 without retrying (RF08)', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result.current.lookup, CNPJ_UNAVAILABLE)

    expect(found).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(UNAVAILABLE_TOAST)
    expect(toast.warning).not.toHaveBeenCalled()
    expect(cnpj_lookup_requests).toEqual([CNPJ_UNAVAILABLE])
  })

  it('returns null and shows the unavailable error on a network error (RF08)', async () => {
    server.use(
      http.get('http://localhost:3000/admin/cnpjs/:cnpj', () =>
        HttpResponse.error()
      )
    )
    const { result } = render_lookup()

    const found = await run_lookup(result.current.lookup, CNPJ_FOUND)

    expect(found).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(UNAVAILABLE_TOAST)
  })

  it('does not cache failures: a CNPJ that failed is requested again (RNF04)', async () => {
    const { result } = render_lookup()

    await run_lookup(result.current.lookup, CNPJ_UNAVAILABLE)
    await run_lookup(result.current.lookup, CNPJ_UNAVAILABLE)

    expect(cnpj_lookup_requests).toEqual([CNPJ_UNAVAILABLE, CNPJ_UNAVAILABLE])
    expect(toast.error).toHaveBeenCalledTimes(2)
  })

  it('reports isLoading while the request is pending', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    server.use(
      http.get('http://localhost:3000/admin/cnpjs/:cnpj', async () => {
        await gate
        return HttpResponse.json(cnpj_found_fixture)
      })
    )
    const { result } = render_lookup()
    expect(result.current.isLoading).toBe(false)

    let pending: Promise<unknown> = Promise.resolve()
    act(() => {
      pending = result.current.lookup(CNPJ_FOUND)
    })

    await waitFor(() => expect(result.current.isLoading).toBe(true))
    release()
    await act(async () => {
      await pending
    })
    expect(result.current.isLoading).toBe(false)
  })
})
