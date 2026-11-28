import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { guest_search_requests } from '@/mocks/guests/guests_handlers'
import { useGuestSearch } from './use_guests'

function make_wrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

function render_search(busca: string) {
  return renderHook(() => useGuestSearch(busca), { wrapper: make_wrapper() })
}

function names(data: { nome_completo: string }[] | undefined) {
  return (data ?? []).map(g => g.nome_completo)
}

describe('useGuestSearch (RF02, RF03)', () => {
  it.each([
    ['an empty term', ''],
    ['a single character', 'm'],
    ['a single character surrounded by spaces', '  m '],
  ])('does not query with %s', async (_case, busca) => {
    const { result } = render_search(busca)

    // Give a pending request the chance to fire before asserting none did.
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(guest_search_requests).toHaveLength(0)
    expect(result.current.data).toBeUndefined()
    expect(result.current.fetchStatus).toBe('idle')
  })

  it('queries GET /guests with busca and limite 10 from 2 characters', async () => {
    const { result } = render_search('ma')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(guest_search_requests).toHaveLength(1)
    expect(guest_search_requests[0].get('busca')).toBe('ma')
    expect(guest_search_requests[0].get('limite')).toBe('10')
  })

  it('returns the guests of the hotel matching the name', async () => {
    const { result } = render_search('maria')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(names(result.current.data)).toEqual(['Maria Silva'])
  })

  it.each([
    ['a formatted CPF', '529.982.247-25'],
    ['a formatted phone', '(11) 99999-0001'],
    ['part of the e-mail', 'maria@exam'],
  ])('finds the guest by %s', async (_case, busca) => {
    const { result } = render_search(busca)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(names(result.current.data)).toContain('Maria Silva')
  })

  it('returns an empty list when nothing matches', async () => {
    const { result } = render_search('zzzz')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('never returns a guest of another hotel (tenancy)', async () => {
    const { result } = render_search('Outro Hotel')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(names(result.current.data)).not.toContain('Hóspede Outro Hotel')
  })
})
