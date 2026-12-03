import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  holidays_requests,
  holidays_unavailable_handler,
  reset_holidays_requests,
} from '@/mocks/holidays/holidays_handlers'
import { server } from '@/mocks/server'
import { useHolidays } from './use_holidays'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
}))
vi.mock('sonner', () => ({ toast }))

// No `retry: false` / staleTime here on purpose: the hook must set them itself.
function make_client() {
  return new QueryClient()
}

function make_wrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

function render_holidays(years: number[], client = make_client()) {
  return renderHook(({ list }) => useHolidays(list), {
    wrapper: make_wrapper(client),
    initialProps: { list: years },
  })
}

describe('useHolidays', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reset_holidays_requests()
  })

  it('returns an empty map while the holidays are loading', () => {
    const { result } = render_holidays([2026])

    expect(result.current).toBeInstanceOf(Map)
    expect(result.current.size).toBe(0)
  })

  it('maps each date of the year to its holiday', async () => {
    const { result } = render_holidays([2026])

    await waitFor(() => expect(result.current.size).toBeGreaterThan(0))
    expect(result.current.get('2026-12-25')?.name).toBe('Natal')
    expect(result.current.get('2026-04-21')?.name).toBe('Tiradentes')
    expect(result.current.has('2026-04-20')).toBe(false)
  })

  it('joins the holidays of every requested year (RF05)', async () => {
    const { result } = render_holidays([2026, 2027])

    await waitFor(() => {
      expect(result.current.get('2026-12-25')?.name).toBe('Natal')
      expect(result.current.get('2027-01-01')?.name).toBe(
        'Confraternização Universal'
      )
    })
    expect([...holidays_requests].sort()).toEqual([2026, 2027])
  })

  it('requests a repeated year only once (RNF02)', async () => {
    const { result } = render_holidays([2026, 2026])

    await waitFor(() => expect(result.current.size).toBeGreaterThan(0))
    expect(holidays_requests).toEqual([2026])
  })

  it('does not request a year again when another consumer asks for it in the session (RNF02)', async () => {
    const client = make_client()
    const first = render_holidays([2026], client)
    await waitFor(() => expect(first.result.current.size).toBeGreaterThan(0))

    const second = render_holidays([2026], client)

    expect(second.result.current.get('2026-12-25')?.name).toBe('Natal')
    expect(holidays_requests).toEqual([2026])
  })

  it('only requests the new year when the visible years change', async () => {
    const { result, rerender } = render_holidays([2026])
    await waitFor(() => expect(result.current.size).toBeGreaterThan(0))

    rerender({ list: [2026, 2027] })

    await waitFor(() =>
      expect(result.current.get('2027-01-01')?.name).toBe(
        'Confraternização Universal'
      )
    )
    expect(holidays_requests).toEqual([2026, 2027])
  })

  it('returns an empty map, with no retry and no toast, when the API answers 503 (RF08, CA10)', async () => {
    server.use(holidays_unavailable_handler)
    const client = make_client()
    const { result } = render_holidays([2026], client)

    await waitFor(() => expect(holidays_requests).toEqual([2026]))
    // With retries enabled the query would keep fetching for seconds.
    await waitFor(() => expect(client.isFetching()).toBe(0))

    expect(result.current.size).toBe(0)
    expect(holidays_requests).toEqual([2026])
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })
})
