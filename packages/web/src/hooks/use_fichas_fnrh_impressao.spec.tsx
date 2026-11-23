import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import {
  LOGO_FUNDO_CLARO_DATA_URL,
  make_hotel_configuracao,
  make_hotel_tema,
} from '@/mocks/hotel_configuracao/hotel_configuracao_handlers'
import { RESERVA_SEM_HOSPEDES_ID } from '@/mocks/reservas/reservas_handlers'
import { server } from '@/mocks/server'
import { useFichasFnrhImpressao } from './use_fichas_fnrh_impressao'

const BASE_URL = 'http://localhost:3000'

function setup(reserva_id: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return {
    client,
    ...renderHook(() => useFichasFnrhImpressao(reserva_id), { wrapper }),
  }
}

async function aguardar_estado(
  result: { current: { tipo: string } },
  tipo: string
) {
  await waitFor(() => expect(result.current.tipo).toBe(tipo))
}

describe('useFichasFnrhImpressao', () => {
  it('starts loading and ends with the sheets of the reservation', async () => {
    const { result } = setup('reserva-102')
    expect(result.current).toEqual({ tipo: 'carregando' })

    await aguardar_estado(result, 'pronta')

    expect(result.current).toEqual({
      tipo: 'pronta',
      reserva_codigo: 'RES-0102',
      fichas: expect.any(Array),
      logo_src: null,
      nome_hotel: null,
    })
    if (result.current.tipo === 'pronta') {
      expect(result.current.fichas).toHaveLength(2)
    }
  })

  it('exposes the logo and the trade name from the hotel configuration', async () => {
    server.use(
      http.get(`${BASE_URL}/hoteis/configuracao`, () =>
        HttpResponse.json(
          make_hotel_configuracao({
            nome_fantasia: 'Pousada Mar Azul',
            nome_hotel: 'Hotel Mar Azul',
            tema: make_hotel_tema({
              logo_principal: LOGO_FUNDO_CLARO_DATA_URL,
            }),
          })
        )
      )
    )
    const { result } = setup('reserva-102')

    await aguardar_estado(result, 'pronta')

    expect(result.current).toMatchObject({
      logo_src: LOGO_FUNDO_CLARO_DATA_URL,
      nome_hotel: 'Pousada Mar Azul',
    })
  })

  it('still resolves without brand when the configuration fails', async () => {
    server.use(
      http.get(`${BASE_URL}/hoteis/configuracao`, () =>
        HttpResponse.json({ message: 'x' }, { status: 500 })
      )
    )
    const { result } = setup('reserva-102')

    await aguardar_estado(result, 'pronta')

    expect(result.current).toMatchObject({ logo_src: null, nome_hotel: null })
  })

  it('reports not found for an unknown reservation (other hotel)', async () => {
    const { result } = setup('reserva-de-outro-hotel')

    await aguardar_estado(result, 'nao_encontrada')
  })

  it('reports no sheets for a reservation without guests', async () => {
    const { result } = setup(RESERVA_SEM_HOSPEDES_ID)

    await aguardar_estado(result, 'sem_fichas')
  })

  it('reports an error when the reservation request fails', async () => {
    server.use(
      http.get(`${BASE_URL}/reservas/:id`, () =>
        HttpResponse.json({ message: 'x' }, { status: 500 })
      )
    )
    const { result } = setup('reserva-102')

    await aguardar_estado(result, 'erro')
  })

  it('fetches the reservation under the query key ["reserva", id]', async () => {
    const { result, client } = setup('reserva-102')

    await aguardar_estado(result, 'pronta')

    expect(client.getQueryData(['reserva', 'reserva-102'])).toMatchObject({
      id: 'reserva-102',
    })
  })
})
