import type { CnpjLookupResult } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

/** Found by the lookup, with every field filled. */
export const CNPJ_FOUND = '19131243000197'
/** Found, but with only cnpj and razao_social filled (the rest null). */
export const CNPJ_PARTIAL = '33000167000101'
/** The API answers 404 (CNPJ não encontrado). */
export const CNPJ_NOT_FOUND = '11222333000181'
/** The API answers 503 (serviço indisponível). */
export const CNPJ_UNAVAILABLE = '11444777000161'
/** Wrong check digit: the API answers 400 (CNPJ inválido). */
export const CNPJ_INVALID = '19131243000198'

export const CNPJ_INVALID_MESSAGE = 'CNPJ inválido.'
export const CNPJ_NOT_FOUND_MESSAGE = 'CNPJ não encontrado.'
export const CNPJ_UNAVAILABLE_MESSAGE =
  'Serviço de consulta de CNPJ indisponível no momento.'

export const cnpj_found_fixture: CnpjLookupResult = {
  cnpj: CNPJ_FOUND,
  razao_social: 'HOTEL EXEMPLO PARTICIPACOES LTDA',
  nome_fantasia: 'Hotel Exemplo',
  email: 'contato@hotelexemplo.com.br',
  telefone: '1133334444',
  cep: '01310930',
  logradouro: 'AVENIDA PAULISTA',
  numero: '1578',
  complemento: 'ANDAR 10',
  bairro: 'BELA VISTA',
  cidade: 'SAO PAULO',
  estado: 'SP',
  cmun: '3550308',
}

export const cnpj_partial_fixture: CnpjLookupResult = {
  cnpj: CNPJ_PARTIAL,
  razao_social: 'EMPRESA PARCIAL SA',
  nome_fantasia: null,
  email: null,
  telefone: null,
  cep: null,
  logradouro: null,
  numero: null,
  complemento: null,
  bairro: null,
  cidade: null,
  estado: null,
  cmun: null,
}

/** Every CNPJ requested to the mock API, in order. */
export const cnpj_lookup_requests: string[] = []

/** Clears the request log; call it before each Vitest test. */
export function reset_cnpj_lookup_requests() {
  cnpj_lookup_requests.length = 0
}

export const cnpjs_handlers = [
  http.get(`${BASE_URL}/admin/cnpjs/:cnpj`, ({ params }) => {
    const cnpj = String(params.cnpj)
    cnpj_lookup_requests.push(cnpj)
    const digits = cnpj.replace(/\D/g, '')
    if (digits.length !== 14 || digits === CNPJ_INVALID) {
      return HttpResponse.json(
        { message: CNPJ_INVALID_MESSAGE },
        { status: 400 }
      )
    }
    if (digits === CNPJ_FOUND) return HttpResponse.json(cnpj_found_fixture)
    if (digits === CNPJ_PARTIAL) return HttpResponse.json(cnpj_partial_fixture)
    if (digits === CNPJ_UNAVAILABLE) {
      return HttpResponse.json(
        { message: CNPJ_UNAVAILABLE_MESSAGE },
        { status: 503 }
      )
    }
    return HttpResponse.json(
      { message: CNPJ_NOT_FOUND_MESSAGE },
      { status: 404 }
    )
  }),
]
