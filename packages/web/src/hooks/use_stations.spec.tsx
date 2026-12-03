import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { type ReactNode, Suspense } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  make_table,
  OTHER_HOTEL_STATION_ID,
  use_stations_api,
} from '@/tests/utils/stations_api'
import {
  STATIONS_QUERY_KEY,
  useActivateStation,
  useCreateStation,
  useDeactivateStation,
  useDeleteStation,
  useStation,
  useStations,
  useUpdateStation,
} from './use_stations'

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <Suspense fallback={null}>{children}</Suspense>
      </QueryClientProvider>
    )
  }
  return { wrapper, invalidate }
}

function expect_stations_invalidated(invalidate: ReturnType<typeof vi.spyOn>) {
  expect(invalidate).toHaveBeenCalledWith(
    expect.objectContaining({ queryKey: [STATIONS_QUERY_KEY] })
  )
}

describe('use_stations', () => {
  describe('useStations (CA01)', () => {
    it('lists the hotel stations with the pagination params', async () => {
      const { requests } = use_stations_api()
      const { wrapper } = setup()

      const { result } = renderHook(
        () => useStations({ pagina: 1, limite: 50, busca: 'rest' }),
        { wrapper }
      )

      await waitFor(() => expect(result.current?.data).toBeDefined())
      expect(result.current.data.data.map(s => s.descricao)).toEqual([
        'Restaurante',
      ])
      expect(result.current.data.meta.total).toBe(1)
      const url = requests[0].url
      expect(url.searchParams.get('pagina')).toBe('1')
      expect(url.searchParams.get('limite')).toBe('50')
      expect(url.searchParams.get('busca')).toBe('rest')
    })
  })

  describe('useStation (CA03)', () => {
    it('loads one station with its tables', async () => {
      use_stations_api()
      const { wrapper } = setup()

      const { result } = renderHook(() => useStation('station-1'), { wrapper })

      await waitFor(() => expect(result.current?.data).toBeDefined())
      expect(result.current.data?.descricao).toBe('Restaurante')
      expect(result.current.data?.mesas.map(m => m.identificacao)).toEqual([
        'Varanda',
        'Janela',
      ])
    })
  })

  describe('mutations', () => {
    it('useCreateStation posts the station with its tables and invalidates the list', async () => {
      const { requests } = use_stations_api()
      const { wrapper, invalidate } = setup()
      const { result } = renderHook(() => useCreateStation(), { wrapper })

      const mesa = {
        identificacao: 'M1',
        lugares: 4,
        formato: 'QUADRADA' as const,
        posicao_x: 0,
        posicao_y: 0,
        rotacao: 0 as const,
      }
      await act(() =>
        result.current.mutateAsync({
          descricao: 'Lounge',
          mapa_colunas: 20,
          mapa_linhas: 12,
          mesas: [mesa],
        })
      )

      const post = requests.find(r => r.method === 'POST')
      expect(post?.body).toEqual({
        descricao: 'Lounge',
        mapa_colunas: 20,
        mapa_linhas: 12,
        mesas: [mesa],
      })
      expect_stations_invalidated(invalidate)
    })

    it('useUpdateStation puts the full table set to the station and invalidates', async () => {
      const { requests } = use_stations_api()
      const { wrapper, invalidate } = setup()
      const { result } = renderHook(() => useUpdateStation('station-1'), {
        wrapper,
      })
      const mesas = [make_table({ id: 'table-1', posicao_x: 6 })]

      await act(() =>
        result.current.mutateAsync({
          descricao: 'Restaurante',
          mapa_colunas: 20,
          mapa_linhas: 12,
          mesas,
        })
      )

      const put = requests.find(r => r.method === 'PUT')
      expect(put?.url.pathname).toBe('/stations/station-1')
      expect(put?.body).toMatchObject({ mesas })
      expect_stations_invalidated(invalidate)
    })

    it.each([
      ['useActivateStation', useActivateStation, 'activate'],
      ['useDeactivateStation', useDeactivateStation, 'deactivate'],
    ] as const)('%s patches /stations/:id/%s and invalidates', async (_name, hook, action) => {
      const { requests } = use_stations_api()
      const { wrapper, invalidate } = setup()
      const { result } = renderHook(() => hook(), { wrapper })

      const station = await act(() => result.current.mutateAsync('station-1'))

      expect(requests.at(-1)?.method).toBe('PATCH')
      expect(requests.at(-1)?.url.pathname).toBe(
        `/stations/station-1/${action}`
      )
      expect(station.ativa).toBe(action === 'activate')
      expect_stations_invalidated(invalidate)
    })

    it('useDeleteStation deletes the station and invalidates', async () => {
      const { requests, store } = use_stations_api()
      const { wrapper, invalidate } = setup()
      const { result } = renderHook(() => useDeleteStation(), { wrapper })

      await act(() => result.current.mutateAsync('station-2'))

      expect(requests.at(-1)).toMatchObject({ method: 'DELETE' })
      expect(store.map(s => s.id)).not.toContain('station-2')
      expect_stations_invalidated(invalidate)
    })

    it('useDeleteStation surfaces the 409 of a station with tables and does not invalidate', async () => {
      const { store } = use_stations_api()
      const { wrapper, invalidate } = setup()
      const { result } = renderHook(() => useDeleteStation(), { wrapper })

      await expect(
        act(() => result.current.mutateAsync('station-1'))
      ).rejects.toMatchObject({ response: { status: 409 } })
      expect(store.map(s => s.id)).toContain('station-1')
      expect(invalidate).not.toHaveBeenCalled()
    })

    it('useDeleteStation gets 404 for a station of another hotel (tenancy)', async () => {
      use_stations_api()
      const { wrapper } = setup()
      const { result } = renderHook(() => useDeleteStation(), { wrapper })

      await expect(
        act(() => result.current.mutateAsync(OTHER_HOTEL_STATION_ID))
      ).rejects.toMatchObject({ response: { status: 404 } })
    })
  })
})
