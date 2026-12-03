import type {
  HotelTemaPublico,
  Orcamento,
  OrcamentoPublicoVisualizacao,
  QuartoDisponivel,
  Reserva,
} from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'
import {
  apply_discount_body,
  type DiscountBody,
  has_discount_fields,
  type MockNight,
} from '../descontos/apply_discount_body'
import { find_guest_summary } from '../guests/guests_handlers'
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
  hospede_id: null,
  hospede: null,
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

/** Quote linked to the seeded guest Maria Silva (`guest-1`); reachable by id only. */
export const ORCAMENTO_COM_HOSPEDE_ID = 'orc-com-hospede'
export const orcamento_com_hospede_fixture: Orcamento = {
  ...orcamento_base,
  id: ORCAMENTO_COM_HOSPEDE_ID,
  token_publico: 'tok-com-hospede',
  lead_id: 'lead-maria',
  lead: {
    id: 'lead-maria',
    nome: 'Maria Silva',
    telefone: '11999990001',
    email: 'maria@example.com',
  },
  hospede_id: 'guest-1',
  hospede: { id: 'guest-1', nome_completo: 'Maria Silva' },
}

export const orcamentos_fixtures: Orcamento[] = [
  orcamento_pendente_fixture,
  orcamento_aprovado_fixture,
  orcamento_cancelado_fixture,
  orcamento_convertido_fixture,
  orcamento_conflito_fixture,
]

export const ORCAMENTO_DESCONTOS_ID = 'orc-descontos'
export const ORCAMENTO_DESCONTO_GERAL_ID = 'orc-desconto-geral'
export const ORCAMENTO_ACIMA_LIMITE_ID = 'orc-acima-limite'
/** PUT with discounts and no authorization token answers 403 for this quote. */
export const ORCAMENTO_SEM_TOKEN_ID = 'orc-sem-token'

const CATEGORIA_LUXO_ID = 'categoria-1'

function make_noite(
  data: string,
  discount_percentage: number,
  net_value: string
): MockNight {
  return {
    data,
    tarifario_id: 'tarifario-1',
    tarifario_nome: 'Tarifa Pensão Completa',
    valor_diaria: net_value,
    gross_value: '300.00',
    discount_percentage,
    net_value,
  }
}

function make_orcamento_com_descontos(
  id: string,
  overrides: Partial<Orcamento>
): Orcamento {
  return {
    ...orcamento_base,
    id,
    token_publico: `tok-${id}`,
    categoria_quarto_id: CATEGORIA_LUXO_ID,
    categoria_quarto: { id: CATEGORIA_LUXO_ID, nome: 'Suíte Luxo' },
    quantidade_criancas: 0,
    quantidade_pets: 0,
    cupom_desconto: 'VERAO10',
    gross_total: '900.00',
    discount_type: null,
    discount_value: null,
    discount_total: '30.00',
    discount_authorized_by_id: null,
    valor_total: '870.00',
    detalhamento_noites: [
      make_noite('2026-12-01', 0, '300.00'),
      make_noite('2026-12-02', 10, '270.00'),
      make_noite('2026-12-03', 0, '300.00'),
    ],
    lead: {
      id: `lead-${id}`,
      nome: 'Patrícia Gomes',
      telefone: '11999990000',
      email: 'patricia@example.com',
    },
    ...overrides,
  }
}

/** Saved quotes with discounts, reachable only by id (not listed). */
function criar_orcamentos_com_descontos(): Orcamento[] {
  return [
    // 3 x 300,00, 10% on the 2nd night, coupon VERAO10.
    make_orcamento_com_descontos(ORCAMENTO_DESCONTOS_ID, {}),
    // General R$ 100,00 distributed over the nights.
    make_orcamento_com_descontos(ORCAMENTO_DESCONTO_GERAL_ID, {
      cupom_desconto: null,
      discount_type: 'valor',
      discount_value: 100,
      discount_total: '100.00',
      discount_authorized_by_id: 'master-1',
      valor_total: '800.00',
      detalhamento_noites: [
        make_noite('2026-12-01', 11.11, '266.67'),
        make_noite('2026-12-02', 11.11, '266.67'),
        make_noite('2026-12-03', 11.11, '266.66'),
      ],
    }),
    // 15% on the 2nd night, authorized by a master (above a 10% user limit).
    make_orcamento_com_descontos(ORCAMENTO_ACIMA_LIMITE_ID, {
      discount_total: '45.00',
      discount_authorized_by_id: 'master-1',
      valor_total: '855.00',
      detalhamento_noites: [
        make_noite('2026-12-01', 0, '300.00'),
        make_noite('2026-12-02', 15, '255.00'),
        make_noite('2026-12-03', 0, '300.00'),
      ],
    }),
    make_orcamento_com_descontos(ORCAMENTO_SEM_TOKEN_ID, {}),
  ]
}

let orcamentos_com_descontos: Orcamento[] = criar_orcamentos_com_descontos()

type GuestLink = Pick<Orcamento, 'hospede_id' | 'hospede'>

/** `hospede_id` changes made by POST/PUT, per quote id (RF09). */
const guest_links = new Map<string, GuestLink>()

/** Last body received by POST /orcamentos and PUT /orcamentos/:id. */
let last_quote_body: Record<string, unknown> | null = null
export function ultimo_corpo_orcamento(): Record<string, unknown> | null {
  return last_quote_body
}

export function reset_orcamentos_com_descontos() {
  orcamentos_com_descontos = criar_orcamentos_com_descontos()
  guest_links.clear()
  last_quote_body = null
}

function with_guest_link(orcamento: Orcamento): Orcamento {
  const link = guest_links.get(orcamento.id)
  return link ? { ...orcamento, ...link } : orcamento
}

/**
 * Applies `hospede_id` of the body: absent keeps, null unlinks, id links a
 * guest of the current hotel. Returns a 404 response for an unknown guest.
 */
function apply_guest_link(id: string, body: Record<string, unknown>) {
  if (!('hospede_id' in body)) return null
  const hospede_id = body.hospede_id as string | null
  if (hospede_id === null) {
    guest_links.set(id, { hospede_id: null, hospede: null })
    return null
  }
  const hospede = find_guest_summary(hospede_id)
  if (!hospede) {
    return HttpResponse.json(
      { message: 'Hóspede não encontrado.' },
      { status: 404 }
    )
  }
  guest_links.set(id, { hospede_id, hospede })
  return null
}

function find_orcamento_com_descontos(id: string | readonly string[]) {
  return orcamentos_com_descontos.find(o => o.id === id)
}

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
  http.post(`${BASE_URL}/orcamentos`, async ({ request }) => {
    const body = ((await request.json().catch(() => ({}))) ?? {}) as Record<
      string,
      unknown
    >
    last_quote_body = body
    const not_found = apply_guest_link(orcamento_pendente_fixture.id, body)
    if (not_found) return not_found
    return HttpResponse.json(with_guest_link(orcamento_pendente_fixture), {
      status: 201,
    })
  }),
  http.put(`${BASE_URL}/orcamentos/:id`, async ({ params, request }) => {
    const raw_body = ((await request.json().catch(() => ({}))) ?? {}) as Record<
      string,
      unknown
    >
    last_quote_body = raw_body
    const known =
      orcamentos_fixtures.some(o => o.id === params.id) ||
      params.id === ORCAMENTO_COM_HOSPEDE_ID ||
      Boolean(find_orcamento_com_descontos(params.id as string))
    if (known) {
      const not_found = apply_guest_link(params.id as string, raw_body)
      if (not_found) return not_found
    }
    const com_descontos = find_orcamento_com_descontos(params.id as string)
    if (com_descontos) {
      const body = raw_body as DiscountBody &
        Partial<Pick<Orcamento, 'cupom_desconto' | 'observacoes' | 'status'>>
      if (has_discount_fields(body)) {
        const calculated = apply_discount_body(
          com_descontos.detalhamento_noites as MockNight[],
          body
        )
        if (
          params.id === ORCAMENTO_SEM_TOKEN_ID &&
          calculated.effective_percentage > 0 &&
          !body.discount_authorization_token
        ) {
          return HttpResponse.json(
            { code: 'DISCOUNT_LIMIT_EXCEEDED', message: 'Acima do limite.' },
            { status: 403 }
          )
        }
        Object.assign(com_descontos, {
          detalhamento_noites: calculated.nights,
          gross_total: calculated.gross_total,
          discount_total: calculated.discount_total,
          valor_total: calculated.valor_total,
          discount_type: calculated.discount_type,
          discount_value: calculated.discount_value,
          discount_authorized_by_id:
            calculated.effective_percentage > 0 &&
            body.discount_authorization_token
              ? 'master-1'
              : calculated.effective_percentage > 0
                ? com_descontos.discount_authorized_by_id
                : null,
        })
      }
      if (body.cupom_desconto !== undefined) {
        com_descontos.cupom_desconto = body.cupom_desconto
      }
      return HttpResponse.json(with_guest_link(com_descontos))
    }
    const orcamento =
      orcamentos_fixtures.find(o => o.id === params.id) ??
      (params.id === ORCAMENTO_COM_HOSPEDE_ID
        ? orcamento_com_hospede_fixture
        : undefined)
    if (!orcamento) {
      return HttpResponse.json(
        { message: 'Orçamento não encontrado.' },
        { status: 404 }
      )
    }
    return HttpResponse.json(with_guest_link(orcamento))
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
    const orcamento =
      orcamentos_fixtures.find(o => o.id === params.id) ??
      find_orcamento_com_descontos(params.id as string) ??
      (params.id === ORCAMENTO_COM_HOSPEDE_ID
        ? orcamento_com_hospede_fixture
        : undefined)
    if (!orcamento) {
      return HttpResponse.json(
        { message: 'Orçamento não encontrado.' },
        { status: 404 }
      )
    }
    return HttpResponse.json(with_guest_link(orcamento))
  }),
]
