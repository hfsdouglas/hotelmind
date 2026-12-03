import type { Hospede, QuartoDisponivel, Reserva } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'
import {
  apply_discount_body,
  type DiscountBody,
  has_discount_fields,
  type MockNight,
} from '../descontos/apply_discount_body'
import { find_guest_summary } from '../guests/guests_handlers'
import { QUARTO_101_ID, QUARTO_102_ID } from '../quartos/quartos_handlers'
import { REGIME_PENSAO_COMPLETA_ID } from '../regimes_alimentacao/regimes_alimentacao_handlers'

const BASE_URL = 'http://localhost:3000'

const QUARTO_LUXO = { categoria_nome: 'Suíte Luxo' }

function make_hospede(
  posicao: number,
  nome: string | null,
  ficha_status: Hospede['ficha_status'],
  overrides: Partial<Hospede> = {}
): Hospede {
  return {
    id: `hospede-${posicao}-${nome ?? 'sem-nome'}`,
    hospede_id: `guest-${posicao}-${nome ?? 'sem-nome'}`,
    posicao,
    ficha_status,
    preenchido_por: ficha_status === 'preenchida' ? 'hotel' : null,
    preenchido_em: null,
    nome_completo: nome,
    nacionalidade: null,
    data_nascimento: null,
    sexo: null,
    profissao: null,
    tipo_documento: null,
    numero_documento: null,
    logradouro: null,
    numero_endereco: null,
    complemento: null,
    bairro: null,
    cidade: null,
    estado: null,
    cep: null,
    pais_residencia: null,
    endereco_estrangeiro: false,
    cmun: null,
    telefone: null,
    email: null,
    motivo_viagem: null,
    meio_transporte: null,
    responsavel_posicao: null,
    ...overrides,
  } as Hospede
}

/** Rev. 1: a position without a pivot row (virtual, always pendente). */
function make_posicao_vazia(posicao: number): Hospede {
  return make_hospede(posicao, null, 'pendente', {
    id: null,
    hospede_id: null,
  } as unknown as Partial<Hospede>)
}

function contar_fichas(hospedes: Hospede[]) {
  return {
    fichas_preenchidas: hospedes.filter(h => h.ficha_status === 'preenchida')
      .length,
    total_hospedes: hospedes.length,
  }
}

const REGIME_PENSAO = {
  id: REGIME_PENSAO_COMPLETA_ID,
  titulo: 'Pensão Completa',
  cor_pulseira: '#10B981',
}

function criar_fixtures_reservas(): Reserva[] {
  const base = {
    hotel_id: 'hotel-1',
    titular_telefone: '11999998888',
    titular_email: 'renata@example.com',
    regime_alimentacao_id: REGIME_PENSAO_COMPLETA_ID,
    parceiro_id: null,
    quantidade_criancas: 0,
    detalhamento_diarias: [],
    token_fnrh_ativo: true,
    fnrh_enviada_em: null,
    check_in_realizado_em: null,
    check_out_realizado_em: null,
    orcamento_id: null,
    regime_alimentacao: REGIME_PENSAO,
    criado_em: '2026-11-01T12:00:00.000Z',
    atualizado_em: '2026-11-01T12:00:00.000Z',
  }
  const hospedes_101 = [
    make_hospede(1, 'Ana Souza', 'preenchida'),
    make_hospede(2, 'Bruno Souza', 'preenchida'),
  ]
  const hospedes_102 = [
    make_posicao_vazia(1),
    make_hospede(2, 'Carlos Lima', 'pendente'),
  ]
  // Titular synced from the guest registry on create (Rev. 1, RF19).
  const hospedes_103 = [
    make_hospede(1, null, 'pendente', {
      preenchido_por: 'sistema',
      preenchido_em: '2026-11-01T12:00:00.000Z',
    } as Partial<Hospede>),
  ]
  const hospedes_104 = [make_hospede(1, 'Diana Reis', 'preenchida')]

  return [
    {
      ...base,
      id: 'reserva-1',
      codigo: 'RES-0001',
      titular_nome: 'Renata Vasconcellos',
      quarto_id: QUARTO_101_ID,
      check_in: '2026-12-20',
      check_out: '2026-12-22',
      quantidade_adultos: 2,
      valor_total: '1000.00',
      status: 'confirmada',
      token_fnrh: 'fnrh-valido',
      fichas_preenchidas: 1,
      total_hospedes: 2,
      observacoes: null,
      quarto: { id: QUARTO_101_ID, identificacao: '101', ...QUARTO_LUXO },
    },
    {
      ...base,
      id: 'reserva-101',
      codigo: 'RES-0101',
      titular_nome: 'Ana Souza',
      quarto_id: QUARTO_101_ID,
      check_in: '2026-12-02',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
      valor_total: '1500.00',
      status: 'confirmada',
      token_fnrh: 'fnrh-101',
      observacoes: 'Chegada tardia',
      quarto: { id: QUARTO_101_ID, identificacao: '101', ...QUARTO_LUXO },
      hospedes: hospedes_101,
      ...contar_fichas(hospedes_101),
    },
    {
      ...base,
      id: 'reserva-102',
      codigo: 'RES-0102',
      titular_nome: 'Fernanda Alves',
      quarto_id: QUARTO_102_ID,
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      quantidade_criancas: 1,
      valor_total: '980.50',
      status: 'confirmada',
      token_fnrh: 'fnrh-102',
      observacoes: null,
      parceiro_id: 'parceiro-1',
      parceiro: { id: 'parceiro-1', razao_social: 'Agência Sol' },
      quarto: { id: QUARTO_102_ID, identificacao: '102', ...QUARTO_LUXO },
      hospedes: hospedes_102,
      ...contar_fichas(hospedes_102),
    },
    {
      ...base,
      id: 'reserva-103',
      codigo: 'RES-0103',
      titular_nome: 'Eduarda Prado',
      quarto_id: QUARTO_101_ID,
      check_in: '2026-12-06',
      check_out: '2026-12-08',
      quantidade_adultos: 1,
      valor_total: '700.00',
      status: 'a_confirmar',
      token_fnrh: 'fnrh-103',
      observacoes: null,
      quarto: { id: QUARTO_101_ID, identificacao: '101', ...QUARTO_LUXO },
      hospedes: hospedes_103,
      ...contar_fichas(hospedes_103),
    },
    {
      ...base,
      id: 'reserva-104',
      codigo: 'RES-0104',
      titular_nome: 'Diana Reis',
      quarto_id: QUARTO_102_ID,
      check_in: '2026-12-05',
      check_out: '2026-12-07',
      quantidade_adultos: 1,
      valor_total: '600.00',
      status: 'check_in',
      token_fnrh: 'fnrh-104',
      observacoes: null,
      quarto: { id: QUARTO_102_ID, identificacao: '102', ...QUARTO_LUXO },
      hospedes: hospedes_104,
      ...contar_fichas(hospedes_104),
    },
  ]
}

export const RESERVA_SEM_HOSPEDES_ID = 'reserva-sem-hospedes'
/** Id of `reserva_convertida_fixture` (conversion of `orc-pendente`). */
export const RESERVA_CONVERTIDA_ID = 'res-42'

function criar_reservas_somente_detalhe(): Reserva[] {
  const [base] = criar_fixtures_reservas()
  return [
    {
      ...base,
      id: RESERVA_SEM_HOSPEDES_ID,
      codigo: 'RES-0199',
      titular_nome: 'Sem Hospedes',
      quarto_id: QUARTO_101_ID,
      check_in: '2026-12-10',
      check_out: '2026-12-12',
      status: 'confirmada',
      token_fnrh: 'fnrh-199',
      quarto: { id: QUARTO_101_ID, identificacao: '101', ...QUARTO_LUXO },
      hospedes: [],
      fichas_preenchidas: 0,
      total_hospedes: 0,
    },
    // Rev. 1: reservation created by converting `orc-pendente` (RES-0042):
    // the titular is synced from the registry (sistema), the rest is virtual.
    {
      ...base,
      id: RESERVA_CONVERTIDA_ID,
      codigo: 'RES-0042',
      titular_nome: 'Renata Vasconcellos',
      quarto_id: QUARTO_101_ID,
      check_in: '2026-12-01',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
      quantidade_criancas: 1,
      status: 'a_confirmar',
      token_fnrh: 'fnrh-42',
      quarto: { id: QUARTO_101_ID, identificacao: '101', ...QUARTO_LUXO },
      hospedes: [
        make_hospede(1, 'Renata Vasconcellos', 'pendente', {
          preenchido_por: 'sistema',
          preenchido_em: '2026-11-20T12:00:00.000Z',
        } as Partial<Hospede>),
        make_posicao_vazia(2),
        make_posicao_vazia(3),
      ],
      fichas_preenchidas: 0,
      total_hospedes: 3,
    },
  ]
}

/** Reservations only reachable by `GET /reservas/:id` (not listed). */
export const reservas_somente_detalhe: Reserva[] =
  criar_reservas_somente_detalhe()

export const RESERVA_DESCONTOS_ID = 'reserva-descontos'
export const RESERVA_ACIMA_LIMITE_ID = 'reserva-acima-limite'
/** PUT with discounts and no authorization token answers 403 for this reservation. */
export const RESERVA_SEM_TOKEN_ID = 'reserva-sem-token'

function make_diaria(
  data: string,
  discount_percentage: number,
  net_value: string
): MockNight {
  return {
    data,
    tarifario_id: 'tarifario-1',
    tarifario_nome: 'Tarifa Fim de Ano',
    valor_diaria: net_value,
    gross_value: '300.00',
    discount_percentage,
    net_value,
  }
}

function make_reserva_com_descontos(
  id: string,
  codigo: string,
  overrides: Partial<Reserva>
): Reserva {
  const [base] = criar_fixtures_reservas()
  return {
    ...base,
    id,
    codigo,
    titular_nome: 'Helena Duarte',
    quarto_id: QUARTO_101_ID,
    check_in: '2026-12-01',
    check_out: '2026-12-04',
    quantidade_adultos: 2,
    token_fnrh: `fnrh-${id}`,
    status: 'a_confirmar',
    quarto: { id: QUARTO_101_ID, identificacao: '101', ...QUARTO_LUXO },
    hospedes: [],
    fichas_preenchidas: 0,
    total_hospedes: 2,
    cupom_desconto: 'VERAO10',
    gross_total: '900.00',
    discount_type: null,
    discount_value: null,
    discount_total: '30.00',
    discount_authorized_by_id: null,
    valor_total: '870.00',
    detalhamento_diarias: [
      make_diaria('2026-12-01', 0, '300.00'),
      make_diaria('2026-12-02', 10, '270.00'),
      make_diaria('2026-12-03', 0, '300.00'),
    ],
    ...overrides,
  }
}

function criar_reservas_com_descontos(): Reserva[] {
  return [
    // 3 x 300,00, 10% on the 2nd night, coupon VERAO10.
    make_reserva_com_descontos(RESERVA_DESCONTOS_ID, 'RES-0501', {}),
    // 15% on the 2nd night, authorized by a master (above a 10% user limit).
    make_reserva_com_descontos(RESERVA_ACIMA_LIMITE_ID, 'RES-0502', {
      discount_total: '45.00',
      discount_authorized_by_id: 'master-1',
      valor_total: '855.00',
      detalhamento_diarias: [
        make_diaria('2026-12-01', 0, '300.00'),
        make_diaria('2026-12-02', 15, '255.00'),
        make_diaria('2026-12-03', 0, '300.00'),
      ],
    }),
    make_reserva_com_descontos(RESERVA_SEM_TOKEN_ID, 'RES-0503', {}),
  ]
}

let reservas_com_descontos: Reserva[] = criar_reservas_com_descontos()

let reservas: Reserva[] = criar_fixtures_reservas()
let ultimo_corpo: unknown = null
let ultimo_corpo_criacao: Record<string, unknown> | null = null
let ultimo_corpo_ficha: Record<string, unknown> | null = null

export function reset_reservas_fixtures() {
  reservas = criar_fixtures_reservas()
  reservas_com_descontos = criar_reservas_com_descontos()
  ultimo_corpo = null
  ultimo_corpo_criacao = null
  ultimo_corpo_ficha = null
}

/** Last body received by PUT /reservas/:id/hospedes/:posicao (RF28: no `concluir`). */
export function ultimo_corpo_salvar_ficha(): Record<string, unknown> | null {
  return ultimo_corpo_ficha
}

/** Last body received by POST /reservas (asserts `hospede_id`, RF11). */
export function ultimo_corpo_criar_reserva(): Record<string, unknown> | null {
  return ultimo_corpo_criacao
}

export function ultimo_corpo_alterar_status(): unknown {
  return ultimo_corpo
}

const disponibilidade: QuartoDisponivel[] = [
  {
    quarto_id: QUARTO_101_ID,
    identificacao: '101',
    categoria_id: 'cat-luxo',
    categoria_nome: 'Suíte Luxo',
    limite_hospedes: 3,
    valor_total: '900.00',
  },
  {
    quarto_id: QUARTO_102_ID,
    identificacao: '102',
    categoria_id: 'cat-luxo',
    categoria_nome: 'Suíte Luxo',
    limite_hospedes: 4,
    valor_total: '900.00',
  },
  {
    quarto_id: '00000000-0000-4000-8000-000000000201',
    identificacao: '201',
    categoria_id: 'cat-standard',
    categoria_nome: 'Suíte Standard',
    limite_hospedes: 2,
    valor_total: '600.00',
  },
]

function enumerate_nights(check_in: string, check_out: string): string[] {
  if (!check_in || !check_out || check_in >= check_out) return []
  const nights: string[] = []
  const [year, month, day] = check_in.split('-').map(Number)
  const current = new Date(Date.UTC(year, month - 1, day))
  while (current.toISOString().slice(0, 10) < check_out) {
    nights.push(current.toISOString().slice(0, 10))
    current.setUTCDate(current.getUTCDate() + 1)
  }
  return nights
}

export const reservas_handlers = [
  http.get(`${BASE_URL}/reservas`, ({ request }) => {
    const params = new URL(request.url).searchParams
    const check_in_de = params.get('check_in_de')
    const check_in_ate = params.get('check_in_ate')
    const filtradas = reservas.filter(
      r =>
        (!check_in_de || r.check_in >= check_in_de) &&
        (!check_in_ate || r.check_in <= check_in_ate)
    )
    return HttpResponse.json({
      data: filtradas,
      meta: {
        pagina: 1,
        limite: 50,
        total: filtradas.length,
        ultima_pagina: 1,
      },
    })
  }),
  // Must be declared before any `/reservas/:id` route
  // Spec 042: each available suite also carries the priced nights (tariff, gross)
  // for the stay requested, so the form can render the "Diárias" grid.
  http.get(`${BASE_URL}/reservas/disponibilidade`, ({ request }) => {
    const params = new URL(request.url).searchParams
    const nights = enumerate_nights(
      params.get('check_in') ?? '',
      params.get('check_out') ?? ''
    )
    return HttpResponse.json(
      disponibilidade.map(quarto => ({
        ...quarto,
        nights: nights.map(data => ({
          data,
          tarifario_id: 'tarifario-1',
          tarifario_nome: 'Tarifa Fim de Ano',
          valor_diaria:
            quarto.categoria_id === 'cat-standard' ? '200.00' : '300.00',
        })),
      }))
    )
  }),
  http.get(`${BASE_URL}/reservas/:id`, ({ params }) => {
    const reserva =
      reservas.find(r => r.id === params.id) ??
      reservas_somente_detalhe.find(r => r.id === params.id) ??
      reservas_com_descontos.find(r => r.id === params.id)
    if (!reserva) {
      return HttpResponse.json(
        { message: 'Reserva não encontrada.' },
        { status: 404 }
      )
    }
    return HttpResponse.json(reserva)
  }),
  http.put(`${BASE_URL}/reservas/:id`, async ({ params, request }) => {
    const reserva =
      reservas_com_descontos.find(r => r.id === params.id) ??
      reservas.find(r => r.id === params.id)
    if (!reserva) {
      return HttpResponse.json(
        { message: 'Reserva não encontrada.' },
        { status: 404 }
      )
    }
    const body = (await request.json()) as DiscountBody &
      Partial<Pick<Reserva, 'titular_nome' | 'cupom_desconto'>>
    if (has_discount_fields(body) && reserva.detalhamento_diarias.length > 0) {
      const calculated = apply_discount_body(
        reserva.detalhamento_diarias as MockNight[],
        body
      )
      if (
        params.id === RESERVA_SEM_TOKEN_ID &&
        calculated.effective_percentage > 0 &&
        !body.discount_authorization_token
      ) {
        return HttpResponse.json(
          { code: 'DISCOUNT_LIMIT_EXCEEDED', message: 'Acima do limite.' },
          { status: 403 }
        )
      }
      Object.assign(reserva, {
        detalhamento_diarias: calculated.nights,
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
              ? reserva.discount_authorized_by_id
              : null,
      })
    }
    if (body.titular_nome) reserva.titular_nome = body.titular_nome
    if (body.cupom_desconto !== undefined) {
      reserva.cupom_desconto = body.cupom_desconto
    }
    return HttpResponse.json(reserva)
  }),
  http.patch(`${BASE_URL}/reservas/:id/status`, async ({ params, request }) => {
    const body = (await request.json()) as { status: Reserva['status'] }
    ultimo_corpo = body
    const reserva = reservas.find(r => r.id === params.id)
    if (!reserva) {
      return HttpResponse.json(
        { message: 'Reserva não encontrada.' },
        { status: 404 }
      )
    }
    reserva.status = body.status
    return HttpResponse.json(reserva)
  }),
  http.put(
    `${BASE_URL}/reservas/:id/hospedes/:posicao`,
    async ({ params, request }) => {
      const reserva = reservas.find(r => r.id === params.id)
      const hospede = reserva?.hospedes?.find(
        h => h.posicao === Number(params.posicao)
      )
      if (!hospede) {
        return HttpResponse.json(
          { message: 'Hóspede não encontrado.' },
          { status: 404 }
        )
      }
      ultimo_corpo_ficha = (await request.json().catch(() => null)) as Record<
        string,
        unknown
      > | null
      // Rev. 1: saving a virtual position creates the pivot row + guest.
      return HttpResponse.json({
        ...hospede,
        id: hospede.id ?? `hospede-${hospede.posicao}-nova`,
        hospede_id: hospede.hospede_id ?? `guest-${hospede.posicao}-novo`,
        ficha_status: 'preenchida',
        preenchido_por: 'hotel',
      })
    }
  ),
  http.post(`${BASE_URL}/reservas`, async ({ request }) => {
    const body = (await request.json()) as Partial<Reserva> & {
      hospede_id?: string | null
    }
    ultimo_corpo_criacao = body as Record<string, unknown>
    if (body.hospede_id && !find_guest_summary(body.hospede_id)) {
      return HttpResponse.json(
        { message: 'Hóspede não encontrado.' },
        { status: 404 }
      )
    }
    const nova: Reserva = {
      ...reservas[0],
      id: 'reserva-nova',
      codigo: 'RES-0002',
      status: 'a_confirmar',
      check_in: body.check_in ?? '',
      check_out: body.check_out ?? '',
      quarto_id: body.quarto_id ?? '',
      titular_nome: body.titular_nome ?? '',
    }
    return HttpResponse.json(nova, { status: 201 })
  }),
  http.get(`${BASE_URL}/comercial/parceiros`, () =>
    HttpResponse.json({
      data: [],
      meta: { pagina: 1, limite: 50, total: 0, ultima_pagina: 1 },
    })
  ),
  http.post(`${BASE_URL}/reservas/:id/link-fnrh/regenerar`, () =>
    HttpResponse.json({ url_token: 'novo-token', ativo: true })
  ),
  http.post(`${BASE_URL}/reservas/:id/link-fnrh/desativar`, () =>
    HttpResponse.json({ url_token: 'token-atual', ativo: false })
  ),
]
