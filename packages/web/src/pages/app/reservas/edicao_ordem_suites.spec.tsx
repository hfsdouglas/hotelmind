import type { QuartoDisponivel, Reserva } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { AuthSessionProvider, MASTER_POLICY } from '@/tests/utils/auth_session'
import { EditarReservaPage } from './[id]/editar'

const BASE_URL = 'http://localhost:3000'
const RESERVA_ID = '33333333-3333-4333-8333-333333333333'
const REGIME_ID = '11111111-1111-4111-8111-111111111111'
const QUARTO_101 = '22222222-2222-4222-8222-222222222101'
const QUARTO_102 = '22222222-2222-4222-8222-222222222102'
const QUARTO_103 = '22222222-2222-4222-8222-222222222103'

function make_suite(
  quarto_id: string,
  identificacao: string
): QuartoDisponivel {
  return {
    quarto_id,
    identificacao,
    categoria_id: 'cat-luxo',
    categoria_nome: 'Suíte Luxo',
    limite_hospedes: 3,
    valor_total: '400.00',
  }
}

/** Reservation currently in Suíte 102 (the room the API reports as occupied). */
const reserva_na_102 = {
  id: RESERVA_ID,
  hotel_id: 'hotel-1',
  codigo: 'RES-0102',
  titular_nome: 'Fernanda Montenegro',
  titular_telefone: null,
  titular_email: null,
  quarto_id: QUARTO_102,
  regime_alimentacao_id: REGIME_ID,
  parceiro_id: null,
  parceiro_comercial_id: null,
  check_in: '2026-12-10',
  check_out: '2026-12-12',
  quantidade_adultos: 2,
  quantidade_criancas: 0,
  quantidade_pets: 0,
  valor_total: '400.00',
  cupom_desconto: null,
  detalhamento_diarias: [],
  status: 'a_confirmar',
  token_fnrh_ativo: true,
  fnrh_enviada_em: null,
  fichas_preenchidas: 0,
  total_hospedes: 2,
  observacoes: null,
  quarto: {
    id: QUARTO_102,
    identificacao: '102',
    categoria_nome: 'Suíte Luxo',
  },
  regime_alimentacao: {
    id: REGIME_ID,
    titulo: 'Café da Manhã',
    cor_pulseira: '#3B82F6',
  },
  hospedes: [],
  criado_em: '2026-11-01T12:00:00.000Z',
  atualizado_em: '2026-11-01T12:00:00.000Z',
} as unknown as Reserva

/**
 * Wires MSW for the edit page. The availability endpoint behaves like the API:
 * room 102 is only returned when the reservation occupying it is ignored.
 * Returns the query strings received by GET /reservas/disponibilidade.
 */
function mock_api({ api_ignora_reserva }: { api_ignora_reserva: boolean }) {
  const disponibilidade_requests: URLSearchParams[] = []
  server.use(
    http.get(`${BASE_URL}/reservas/disponibilidade`, ({ request }) => {
      const params = new URL(request.url).searchParams
      disponibilidade_requests.push(params)
      const ignora_atual =
        api_ignora_reserva && params.get('ignorar_reserva_id') === RESERVA_ID
      return HttpResponse.json(
        ignora_atual
          ? [
              make_suite(QUARTO_101, '101'),
              make_suite(QUARTO_102, '102'),
              make_suite(QUARTO_103, '103'),
            ]
          : [make_suite(QUARTO_101, '101'), make_suite(QUARTO_103, '103')]
      )
    }),
    http.get(`${BASE_URL}/reservas/:id`, () =>
      HttpResponse.json(reserva_na_102)
    ),
    http.get(`${BASE_URL}/regimes_alimentacao`, () =>
      HttpResponse.json({
        data: [
          {
            id: REGIME_ID,
            hotel_id: 'hotel-1',
            titulo: 'Café da Manhã',
            descricao: null,
            cor_pulseira: '#3B82F6',
            ativo: true,
            criado_em: '2026-01-01T00:00:00.000Z',
            atualizado_em: '2026-01-01T00:00:00.000Z',
          },
        ],
        meta: { pagina: 1, limite: 250, total: 1, ultima_pagina: 1 },
      })
    ),
    http.get(`${BASE_URL}/comercial/parceiros`, () =>
      HttpResponse.json({
        data: [],
        meta: { pagina: 1, limite: 250, total: 0, ultima_pagina: 1 },
      })
    )
  )
  return disponibilidade_requests
}

function render_edit() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <AuthSessionProvider policy={MASTER_POLICY}>
        <MemoryRouter initialEntries={[`/reservas/${RESERVA_ID}/editar`]}>
          <Routes>
            <Route
              path="/reservas/:id/editar"
              element={<EditarReservaPage />}
            />
          </Routes>
        </MemoryRouter>
      </AuthSessionProvider>
    </QueryClientProvider>
  )
}

async function suite_buttons_in_order() {
  await screen.findByRole('button', { name: /^Suíte 101/ })
  return screen
    .getAllByRole('button', { name: /^Suíte \d+/ })
    .map(button => button.textContent?.match(/Suíte (\d+)/)?.[1])
}

describe('EditarReservaPage - ordem das suítes (bug: suíte atual aparece primeiro)', () => {
  it('consulta a disponibilidade ignorando a própria reserva', async () => {
    const requests = mock_api({ api_ignora_reserva: true })

    render_edit()

    await waitFor(() => expect(requests.length).toBeGreaterThan(0))
    expect(requests.at(-1)?.get('ignorar_reserva_id')).toBe(RESERVA_ID)
  })

  it('lista as suítes na ordem natural 101, 102, 103 quando a API devolve a suíte atual', async () => {
    mock_api({ api_ignora_reserva: true })

    render_edit()

    await waitFor(async () =>
      expect(await suite_buttons_in_order()).toEqual(['101', '102', '103'])
    )
  })

  it('mantém a ordem natural 101, 102, 103 ao incluir a suíte atual ausente da resposta', async () => {
    mock_api({ api_ignora_reserva: false })

    render_edit()

    await waitFor(async () =>
      expect(await suite_buttons_in_order()).toEqual(['101', '102', '103'])
    )
  })
})
