import type { CepLookupResult } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

/** Found by the lookup (Avenida Paulista, São Paulo/SP, IBGE 3550308). */
export const CEP_FOUND = '01310930'
/** BrasilAPI unavailable, answered by the system fallback (`source: "system"`). */
export const CEP_SYSTEM_FALLBACK = '20040002'
/** The API answers 404 (CEP não encontrado). */
export const CEP_NOT_FOUND = '99999999'
/** The API answers 503 (serviço indisponível). */
export const CEP_UNAVAILABLE = '00000000'
/** Public FNRH token rejected by the CEP route (404, link inválido). */
export const TOKEN_FNRH_CEP_INVALIDO = 'fnrh-cep-invalido'

export const CEP_NOT_FOUND_MESSAGE = 'CEP não encontrado.'
export const CEP_UNAVAILABLE_MESSAGE =
  'Serviço de consulta de endereços indisponível no momento.'

export const cep_found_fixture: CepLookupResult = {
  cep: CEP_FOUND,
  logradouro: 'Avenida Paulista',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  cmun: '3550308',
  source: 'brasil_api',
}

export const cep_system_fixture: CepLookupResult = {
  cep: CEP_SYSTEM_FALLBACK,
  logradouro: 'Avenida Rio Branco',
  bairro: 'Centro',
  cidade: 'Rio de Janeiro',
  estado: 'RJ',
  cmun: '3304557',
  source: 'system',
}

/** Every CEP requested to the mock API, in order (both routes). */
export const cep_lookup_requests: string[] = []

/** Clears the request log; called after each Vitest test. */
export function reset_cep_lookup_requests() {
  cep_lookup_requests.length = 0
}

function answer(cep: string) {
  cep_lookup_requests.push(cep)
  const digits = cep.replace(/\D/g, '')
  if (digits.length !== 8) {
    return HttpResponse.json(
      { message: 'CEP deve ter 8 dígitos.' },
      { status: 400 }
    )
  }
  if (digits === CEP_FOUND) return HttpResponse.json(cep_found_fixture)
  if (digits === CEP_SYSTEM_FALLBACK) {
    return HttpResponse.json(cep_system_fixture)
  }
  if (digits === CEP_UNAVAILABLE) {
    return HttpResponse.json(
      { message: CEP_UNAVAILABLE_MESSAGE },
      { status: 503 }
    )
  }
  return HttpResponse.json({ message: CEP_NOT_FOUND_MESSAGE }, { status: 404 })
}

export const ceps_handlers = [
  http.get(`${BASE_URL}/ceps/:cep`, ({ params }) => answer(String(params.cep))),

  http.get(`${BASE_URL}/reservas/publico/:token/ceps/:cep`, ({ params }) => {
    if (String(params.token) === TOKEN_FNRH_CEP_INVALIDO) {
      return HttpResponse.json(
        { message: 'Link de preenchimento da FNRH inválido ou expirado.' },
        { status: 404 }
      )
    }
    return answer(String(params.cep))
  }),
]
