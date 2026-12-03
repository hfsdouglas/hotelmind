import type {
  FnrhPublicaView,
  FnrhTemaPublico,
  Hospede,
} from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

export const TOKEN_FNRH_VALIDO = 'fnrh-valido'
export const TOKEN_FNRH_TEMA = 'fnrh-tema'
export const TOKEN_FNRH_TEMA_SEM_LOGO = 'fnrh-tema-sem-logo'
export const TOKEN_FNRH_LOGO_INVALIDO = 'fnrh-logo-invalido'

// Hotel A: themed (violet palette + logo). Hotel B: green primary, no logo.
export const tema_hotel_a_fixture: FnrhTemaPublico = {
  logo_principal:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  cor_primaria: '#7c3aed',
  cor_secundaria: '#64748b',
  cor_fundo: '#fdf4ff',
  cor_superficie: '#faf5ff',
  cor_texto_principal: '#1e1b4b',
  cor_texto_secundario: '#475569',
  cor_destaque: '#f59e0b',
}

export const tema_hotel_b_fixture: FnrhTemaPublico = {
  ...tema_hotel_a_fixture,
  cor_primaria: '#16a34a',
  logo_principal: null,
}

function make_hospede(overrides: Partial<Hospede> = {}): Hospede {
  return {
    id: 'hospede-1',
    hospede_id: 'guest-hospede-1',
    posicao: 1,
    ficha_status: 'pendente',
    preenchido_por: null,
    preenchido_em: null,
    nome_completo: null,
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

const fnrh_view: FnrhPublicaView = {
  hotel_nome: 'Hotel Fazenda Paraíso',
  titular_nome: 'Renata Vasconcellos',
  check_in: '2026-12-20',
  check_out: '2026-12-22',
  quarto_identificacao: '101',
  total_hospedes: 2,
  fnrh_enviada_em: null,
  hospedes: [
    make_hospede({
      ficha_status: 'preenchida',
      preenchido_por: 'sistema',
      nome_completo: 'Renata Vasconcellos',
    }),
    // Rev. 1: empty position (no pivot row) comes virtual with id null.
    make_hospede({
      id: null,
      hospede_id: null,
      posicao: 2,
    } as unknown as Partial<Hospede>),
  ],
  tema: null,
}

export const fnrh_view_com_tema: FnrhPublicaView = {
  ...fnrh_view,
  hotel_nome: 'Hotel Ametista',
  tema: tema_hotel_a_fixture,
}

const views_por_token: Record<string, FnrhPublicaView> = {
  [TOKEN_FNRH_VALIDO]: fnrh_view,
  [TOKEN_FNRH_TEMA]: fnrh_view_com_tema,
  [TOKEN_FNRH_TEMA_SEM_LOGO]: {
    ...fnrh_view_com_tema,
    tema: { ...tema_hotel_a_fixture, logo_principal: null },
  },
  [TOKEN_FNRH_LOGO_INVALIDO]: {
    ...fnrh_view_com_tema,
    tema: {
      ...tema_hotel_a_fixture,
      logo_principal: 'https://invalid.local/logo-quebrado.png',
    },
  },
}

let ultimo_corpo_ficha_publica: Record<string, unknown> | null = null

/** Last body received by the public ficha PUT (RF28: no `concluir`). */
export function ultimo_corpo_salvar_ficha_publica(): Record<
  string,
  unknown
> | null {
  return ultimo_corpo_ficha_publica
}

export const fnrh_handlers = [
  http.get(`${BASE_URL}/reservas/publico/:token`, ({ params }) => {
    const view = views_por_token[String(params.token)]
    if (!view) {
      return HttpResponse.json({ message: 'Não encontrado' }, { status: 404 })
    }
    return HttpResponse.json(view)
  }),

  // Saves a public ficha (E2E): echoes the guest with the sent data, so the
  // public page never falls through to a real API.
  http.put(
    `${BASE_URL}/reservas/publico/:token/hospedes/:posicao`,
    async ({ params, request }) => {
      const view = views_por_token[String(params.token)]
      const posicao = Number(params.posicao)
      const atual = view?.hospedes.find(h => h.posicao === posicao)
      if (!view || !atual) {
        return HttpResponse.json({ message: 'Não encontrado' }, { status: 404 })
      }
      const dados = (await request.json()) as Record<string, unknown>
      ultimo_corpo_ficha_publica = dados
      return HttpResponse.json({
        ...atual,
        ...dados,
        id: atual.id ?? `hospede-${posicao}-nova`,
        hospede_id: atual.hospede_id ?? `guest-${posicao}-novo`,
        ficha_status: 'preenchida',
        preenchido_por: 'cliente',
      })
    }
  ),
]
