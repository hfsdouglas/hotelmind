import type {
  HotelTemaPublico,
  Orcamento,
  OrcamentoPublicoVisualizacao,
  QuartoDisponivel,
  Reserva,
} from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'
import { QUARTO_102_ID } from '../quartos/quartos_handlers'
import { REGIME_PENSAO_COMPLETA_ID } from '../regimes_alimentacao/regimes_alimentacao_handlers'

const BASE_URL = 'http://localhost:3000'

export const TOKEN_ORCAMENTO_VALIDO = 'orcamento-valido'
export const TOKEN_ORCAMENTO_CONVERTIDO = 'orcamento-convertido'
export const TOKEN_ORCAMENTO_TEMATIZADO = 'orcamento-tematizado'
export const TOKEN_ORCAMENTO_SEM_LOGO = 'orcamento-sem-logo'
export const ORCAMENTO_CONFLITO_ID = 'orc-conflito'
export const MENSAGEM_CONFLITO_SUITE =
  'A suíte selecionada já possui reserva no período informado.'

export const TEMA_HOTEL_FIXTURE: HotelTemaPublico = {
  logo_principal:
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><rect width='40' height='40' fill='%237c3aed'/></svg>",
  cor_primaria: '#7c3aed',
  cor_secundaria: '#64748b',
  cor_fundo: '#fff7ed',
  cor_superficie: '#ffffff',
  cor_texto_principal: '#0f172a',
  cor_texto_secundario: '#475569',
  cor_destaque: '#f59e0b',
}

const orcamento_publico: OrcamentoPublicoVisualizacao = {
  token_publico: TOKEN_ORCAMENTO_VALIDO,
  hotel_nome: 'Hotel Fazenda Paraíso',
  hotel_telefone: '11999998888',
  check_in: '2026-12-20',
  check_out: '2026-12-22',
  total_noites: 2,
  quantidade_adultos: 2,
  quantidade_criancas: 1,
  quantidade_pets: 0,
  regime_alimentacao: { nome: 'Pensão Completa', cor: '#10B981' },
  categoria_quarto: { nome: 'Chalé Família' },
  lead_nome: 'Renata Vasconcellos',
  detalhamento_noites: [
    {
      data: '2026-12-20',
      tarifario_id: 't1',
      tarifario_nome: 'Tarifa Fim de Ano',
      valor_diaria: '500.00',
    },
    {
      data: '2026-12-21',
      tarifario_id: 't1',
      tarifario_nome: 'Tarifa Fim de Ano',
      valor_diaria: '500.00',
    },
  ],
  valor_total: '1000.00',
  status: 'pendente',
  criado_em: '2026-11-04T12:00:00Z',
  tema: null,
}

const orcamento_base: Orcamento = {
  id: 'orc-pendente',
  hotel_id: 'hotel-1',
  lead_id: 'lead-1',
  parceiro_id: null,
  regime_alimentacao_id: REGIME_PENSAO_COMPLETA_ID,
  categoria_quarto_id: 'cat-luxo',
  check_in: '2026-12-01',
  check_out: '2026-12-04',
  quantidade_adultos: 2,
  quantidade_criancas: 1,
  quantidade_pets: 1,
  valor_total: '1500.00',
  detalhamento_noites: [],
  token_publico: 'tok-pendente',
  status: 'pendente',
  observacoes: null,
  cupom_desconto: 'PROMO10',
  lead: {
    id: 'lead-1',
    nome: 'Renata Vasconcellos',
    telefone: '11999990000',
    email: 'renata@example.com',
  },
  regime_alimentacao: {
    id: REGIME_PENSAO_COMPLETA_ID,
    titulo: 'Pensão Completa',
    cor_pulseira: '#10B981',
  },
  categoria_quarto: { id: 'cat-luxo', nome: 'Suíte Luxo' },
  reserva: null,
  criado_em: '2026-11-20T12:00:00.000Z',
  atualizado_em: '2026-11-20T12:00:00.000Z',
}

export const orcamento_pendente_fixture: Orcamento = { ...orcamento_base }

export const orcamento_aprovado_fixture: Orcamento = {
  ...orcamento_base,
  id: 'orc-aprovado',
  token_publico: 'tok-aprovado',
  status: 'aprovado',
  lead: {
    id: 'lead-2',
    nome: 'Bruno Albuquerque',
    telefone: '11988887777',
    email: 'bruno@example.com',
  },
}

export const orcamento_cancelado_fixture: Orcamento = {
  ...orcamento_base,
  id: 'orc-cancelado',
  token_publico: 'tok-cancelado',
  status: 'cancelado',
  lead: {
    id: 'lead-3',
    nome: 'Carla Menezes',
    telefone: '11977776666',
    email: 'carla@example.com',
  },
}

export const orcamento_convertido_fixture: Orcamento = {
  ...orcamento_base,
  id: 'orc-convertido',
  token_publico: TOKEN_ORCAMENTO_CONVERTIDO,
  status: 'aprovado',
  reserva: { id: 'res-1', codigo: 'RES-0001' },
  lead: {
    id: 'lead-4',
    nome: 'Diego Tavares',
    telefone: '11966665555',
    email: 'diego@example.com',
  },
}

export const orcamento_conflito_fixture: Orcamento = {
  ...orcamento_base,
  id: ORCAMENTO_CONFLITO_ID,
  token_publico: 'tok-conflito',
  status: 'pendente',
  lead: {
    id: 'lead-5',
    nome: 'Elisa Prado',
    telefone: '11955554444',
    email: 'elisa@example.com',
  },
}

export const orcamentos_fixtures: Orcamento[] = [
  orcamento_pendente_fixture,
  orcamento_aprovado_fixture,
  orcamento_cancelado_fixture,
  orcamento_convertido_fixture,
  orcamento_conflito_fixture,
]

export const reserva_convertida_fixture: Reserva = {
  id: 'res-42',
  hotel_id: 'hotel-1',
  codigo: 'RES-0042',
  titular_nome: 'Renata Vasconcellos',
  titular_telefone: '11999990000',
  titular_email: 'renata@example.com',
  quarto_id: '00000000-0000-4000-8000-000000000101',
  regime_alimentacao_id: REGIME_PENSAO_COMPLETA_ID,
  parceiro_id: null,
  check_in: '2026-12-01',
  check_out: '2026-12-04',
  quantidade_adultos: 2,
  quantidade_criancas: 1,
  valor_total: '1500.00',
  detalhamento_diarias: [],
  status: 'a_confirmar',
  token_fnrh: 'fnrh-42',
  token_fnrh_ativo: true,
  fnrh_enviada_em: null,
  fichas_preenchidas: 0,
  total_hospedes: 3,
  observacoes: null,
  orcamento_id: orcamento_pendente_fixture.id,
  criado_em: '2026-11-24T12:00:00.000Z',
  atualizado_em: '2026-11-24T12:00:00.000Z',
}

const alternativa_quarto_102: QuartoDisponivel = {
  quarto_id: QUARTO_102_ID,
  identificacao: '102',
  categoria_id: 'cat-luxo',
  categoria_nome: 'Suíte Luxo',
  limite_hospedes: 3,
  valor_total: '1500.00',
}

const orcamento_publico_convertido: OrcamentoPublicoVisualizacao = {
  ...orcamento_publico,
  token_publico: TOKEN_ORCAMENTO_CONVERTIDO,
  status: 'aprovado',
}

export const orcamentos_handlers = [
  http.get(`${BASE_URL}/orcamentos`, () =>
    HttpResponse.json({
      data: orcamentos_fixtures,
      meta: {
        pagina: 1,
        limite: 50,
        total: orcamentos_fixtures.length,
        ultima_pagina: 1,
      },
    })
  ),
  http.get(`${BASE_URL}/comercial/parceiros`, () =>
    HttpResponse.json({
      data: [],
      meta: { pagina: 1, limite: 250, total: 0, ultima_pagina: 1 },
    })
  ),
  // Spec 042: creating a quote answers with the pending fixture so the e2e flow
  // can land on its edit page.
  http.post(`${BASE_URL}/orcamentos`, () =>
    HttpResponse.json(orcamento_pendente_fixture, { status: 201 })
  ),
  http.put(`${BASE_URL}/orcamentos/:id`, ({ params }) => {
    const orcamento = orcamentos_fixtures.find(o => o.id === params.id)
    if (!orcamento) {
      return HttpResponse.json(
        { message: 'Orçamento não encontrado.' },
        { status: 404 }
      )
    }
    return HttpResponse.json(orcamento)
  }),
  http.post(`${BASE_URL}/orcamentos/:id/converter`, ({ params }) => {
    if (params.id === ORCAMENTO_CONFLITO_ID) {
      return HttpResponse.json(
        {
          message: MENSAGEM_CONFLITO_SUITE,
          alternativas: [alternativa_quarto_102],
        },
        { status: 409 }
      )
    }
    return HttpResponse.json(reserva_convertida_fixture, { status: 201 })
  }),
  http.get(`${BASE_URL}/orcamentos/publico/:token`, ({ params }) => {
    if (params.token === TOKEN_ORCAMENTO_CONVERTIDO) {
      return HttpResponse.json(orcamento_publico_convertido)
    }
    if (params.token === TOKEN_ORCAMENTO_TEMATIZADO) {
      return HttpResponse.json({
        ...orcamento_publico,
        token_publico: TOKEN_ORCAMENTO_TEMATIZADO,
        tema: TEMA_HOTEL_FIXTURE,
      })
    }
    if (params.token === TOKEN_ORCAMENTO_SEM_LOGO) {
      return HttpResponse.json({
        ...orcamento_publico,
        token_publico: TOKEN_ORCAMENTO_SEM_LOGO,
        tema: { ...TEMA_HOTEL_FIXTURE, logo_principal: null },
      })
    }
    if (params.token !== TOKEN_ORCAMENTO_VALIDO) {
      return HttpResponse.json({ message: 'Não encontrado' }, { status: 404 })
    }
    return HttpResponse.json(orcamento_publico)
  }),
  http.get(`${BASE_URL}/orcamentos/:id`, ({ params }) => {
    const orcamento = orcamentos_fixtures.find(o => o.id === params.id)
    if (!orcamento) {
      return HttpResponse.json(
        { message: 'Orçamento não encontrado.' },
        { status: 404 }
      )
    }
    return HttpResponse.json(orcamento)
  }),
]
