import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  guest_lookup_requests,
  LOOKUP_AMBIGUOUS_EMAIL,
  LOOKUP_AMBIGUOUS_PHONE,
  LOOKUP_ERROR_PHONE,
  LOOKUP_OTHER_HOTEL_EMAIL,
  LOOKUP_OTHER_HOTEL_PHONE,
  LOOKUP_SINGLE_EMAIL,
  LOOKUP_SINGLE_PHONE,
} from '@/mocks/guests/guests_handlers'
import { server } from '@/mocks/server'
import { useGuestContactLookup } from './use_guest_contact_lookup'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

const LOOKUP_URL = 'http://localhost:3000/guests/lookup'

// No `retry: false` here on purpose: the hook itself must disable retries.
function make_wrapper() {
  const client = new QueryClient()
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

function render_lookup() {
  return renderHook(() => useGuestContactLookup(), { wrapper: make_wrapper() })
}

async function run_lookup(
  result: { current: ReturnType<typeof useGuestContactLookup> },
  params: { telefone: string } | { email: string }
) {
  let found: unknown = 'unset'
  await act(async () => {
    found = await result.current.lookup(params)
  })
  return found as Awaited<ReturnType<typeof result.current.lookup>>
}

describe('useGuestContactLookup (RF06, RF07, RNF03)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the single guest matching the phone', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result, { telefone: LOOKUP_SINGLE_PHONE })

    expect(found?.ambiguous).toBe(false)
    expect(found?.guest?.nome_completo).toBe('Maria Silva')
    expect(guest_lookup_requests[0].get('telefone')).toBe(LOOKUP_SINGLE_PHONE)
    expect(guest_lookup_requests[0].has('email')).toBe(false)
  })

  it('returns the single guest matching the e-mail', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result, { email: LOOKUP_SINGLE_EMAIL })

    expect(found?.guest?.nome_completo).toBe('Maria Silva')
    expect(guest_lookup_requests[0].get('email')).toBe(LOOKUP_SINGLE_EMAIL)
    expect(guest_lookup_requests[0].has('telefone')).toBe(false)
  })

  it('returns guest null and ambiguous false without a match', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result, { telefone: '11911112222' })

    expect(found).toEqual({ guest: null, ambiguous: false })
  })

  it.each([
    ['phone', { telefone: LOOKUP_AMBIGUOUS_PHONE }],
    ['e-mail', { email: LOOKUP_AMBIGUOUS_EMAIL }],
  ])('returns ambiguous true when 2+ guests share the %s', async (_case, params) => {
    const { result } = render_lookup()

    const found = await run_lookup(result, params)

    expect(found).toEqual({ guest: null, ambiguous: true })
  })

  it.each([
    ['phone', { telefone: LOOKUP_OTHER_HOTEL_PHONE }],
    ['e-mail', { email: LOOKUP_OTHER_HOTEL_EMAIL }],
  ])('never returns a guest of another hotel by %s (tenancy)', async (_case, params) => {
    const { result } = render_lookup()

    const found = await run_lookup(result, params)

    expect(found).toEqual({ guest: null, ambiguous: false })
  })

  it('caches the same contact: a second lookup does not request again', async () => {
    const { result } = render_lookup()

    await run_lookup(result, { telefone: LOOKUP_SINGLE_PHONE })
    const second = await run_lookup(result, { telefone: LOOKUP_SINGLE_PHONE })

    expect(second?.guest?.nome_completo).toBe('Maria Silva')
    expect(guest_lookup_requests).toHaveLength(1)
  })

  it('does not share the cache between phone and e-mail lookups', async () => {
    const { result } = render_lookup()

    await run_lookup(result, { telefone: LOOKUP_SINGLE_PHONE })
    await run_lookup(result, { email: LOOKUP_SINGLE_EMAIL })

    expect(guest_lookup_requests).toHaveLength(2)
  })

  it('resolves to null on 5xx without retrying and without any toast', async () => {
    const { result } = render_lookup()

    const found = await run_lookup(result, { telefone: LOOKUP_ERROR_PHONE })

    expect(found).toBeNull()
    expect(guest_lookup_requests).toHaveLength(1)
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
    expect(toast.info).not.toHaveBeenCalled()
  })

  it('resolves to null on a network error without any toast', async () => {
    server.use(http.get(LOOKUP_URL, () => HttpResponse.error()))
    const { result } = render_lookup()

    const found = await run_lookup(result, { telefone: LOOKUP_SINGLE_PHONE })

    expect(found).toBeNull()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('reports isLoading while the request is pending', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>(resolve => {
      release = resolve
    })
    server.use(
      http.get(LOOKUP_URL, async () => {
        await gate
        return HttpResponse.json({ guest: null, ambiguous: false })
      })
    )
    const { result } = render_lookup()
    expect(result.current.isLoading).toBe(false)

    let pending: Promise<unknown> = Promise.resolve()
    act(() => {
      pending = result.current.lookup({ telefone: LOOKUP_SINGLE_PHONE })
    })

    await waitFor(() => expect(result.current.isLoading).toBe(true))
    release()
    await act(async () => {
      await pending
    })
    expect(result.current.isLoading).toBe(false)
  })
})
