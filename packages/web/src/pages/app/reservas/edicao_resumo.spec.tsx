import type { QuartoDisponivel, Reserva } from '@hotelmind/contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { AuthSessionProvider, MASTER_POLICY } from '@/tests/utils/auth_session'
import { EditarReservaPage } from './[id]/editar'

const BASE_URL = 'http://localhost:3000'
const RESERVA_ID = '33333333-3333-4333-8333-333333333333'
const REGIME_ID = '11111111-1111-4111-8111-111111111111'
const QUARTO_102 = '22222222-2222-4222-8222-222222222102'

function make_suite(
  quarto_id: string,
  identificacao: string
): QuartoDisponivel {
  return {
    quarto_id,
    identificacao,
    categoria_id: 'cat-luxo',
    categoria_nome: 'Suítes Luxo',
    limite_hospedes: 3,
    valor_total: '400.00',
  }
}

/** Reservation (already converted from a quote) in Suíte 102, 2 nights. */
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
    categoria_nome: 'Suítes Luxo',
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

function mock_api() {
  server.use(
    http.get(`${BASE_URL}/reservas/disponibilidade`, () =>
      HttpResponse.json([make_suite(QUARTO_102, '102')])
    ),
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

describe('EditarReservaPage - resumo da seleção (bug: card diz "Proposta" em reserva)', () => {
  it('não exibe o prefixo "Proposta selecionada" no resumo da reserva', async () => {
    mock_api()

    render_edit()

    expect(
      await screen.findByText(/Suíte 102 \(Suítes Luxo\) • Café da Manhã/)
    ).toBeInTheDocument()
    expect(screen.queryByText(/Proposta selecionada/)).not.toBeInTheDocument()
  })

  it('exibe apenas suíte, categoria e regime no resumo da reserva', async () => {
    mock_api()

    render_edit()

    expect(
      await screen.findByText(/^Suíte 102 \(Suítes Luxo\) • Café da Manhã$/)
    ).toBeInTheDocument()
  })
})
