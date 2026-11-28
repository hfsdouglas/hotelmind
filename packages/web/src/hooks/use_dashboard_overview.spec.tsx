import type { DashboardOverview } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { delay, HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { useDashboardOverview } from './use_dashboard_overview'

const URL = 'http://localhost:3000/dashboard/overview'

function make_overview(
  overrides: Partial<DashboardOverview> = {}
): DashboardOverview {
  return {
    date: '2026-11-28',
    check_ins: 3,
    check_outs: 2,
    confirmed_reservations: 5,
    total_guests: 40,
    total_children: 6,
    occupied_rooms: 12,
    available_rooms: 8,
    total_rooms: 20,
    occupancy_rate: 60,
    guests_by_meal_plan: [],
    rooms_by_category: [],
    ...overrides,
  }
}

function setup(initial_date: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(({ date }) => useDashboardOverview(date), {
    wrapper,
    initialProps: { date: initial_date },
  })
}

function echo_date_handler(requested: string[]) {
  return http.get(URL, ({ request }) => {
    const date = new globalThis.URL(request.url).searchParams.get('date') ?? ''
    requested.push(date)
    return HttpResponse.json(
      make_overview({ date, check_ins: date === '2026-11-29' ? 7 : 3 })
    )
  })
}

describe('useDashboardOverview', () => {
  it('busca a visão geral da data informada', async () => {
    const requested: string[] = []
    server.use(echo_date_handler(requested))

    const { result } = setup('2026-11-28')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(requested).toEqual(['2026-11-28'])
    expect(result.current.data).toEqual(
      make_overview({ date: '2026-11-28', check_ins: 3 })
    )
  })

  it('refaz a consulta com a nova data quando a data muda', async () => {
    const requested: string[] = []
    server.use(echo_date_handler(requested))
    const { result, rerender } = setup('2026-11-28')
    await waitFor(() => expect(result.current.data?.date).toBe('2026-11-28'))

    rerender({ date: '2026-11-29' })

    await waitFor(() => expect(result.current.data?.date).toBe('2026-11-29'))
    expect(result.current.data?.check_ins).toBe(7)
    expect(requested).toEqual(['2026-11-28', '2026-11-29'])
  })

  it('mantém os dados anteriores enquanto a nova data carrega', async () => {
    server.use(
      http.get(URL, async ({ request }) => {
        const date = new globalThis.URL(request.url).searchParams.get('date')
        if (date === '2026-11-29') await delay(200)
        return HttpResponse.json(make_overview({ date: date ?? '' }))
      })
    )
    const { result, rerender } = setup('2026-11-28')
    await waitFor(() => expect(result.current.data?.date).toBe('2026-11-28'))

    rerender({ date: '2026-11-29' })

    expect(result.current.data?.date).toBe('2026-11-28')
    expect(result.current.isPlaceholderData).toBe(true)
    await waitFor(() => expect(result.current.data?.date).toBe('2026-11-29'))
  })

  it('expõe erro quando a API falha', async () => {
    server.use(
      http.get(URL, () =>
        HttpResponse.json({ message: 'falha' }, { status: 500 })
      )
    )

    const { result } = setup('2026-11-28')

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
