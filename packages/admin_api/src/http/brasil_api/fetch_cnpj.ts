import type { CnpjLookupResult } from '@hotelmind/contracts'
import { CnpjServiceUnavailableError } from '@/core/errors/cnpj_errors'
import {
  BrasilApiError,
  type BrasilApiProvider,
  brasil_api,
} from '@/lib/brasil_api'
import type { BrasilApiCnpj } from './brasil_api_cnpj_types'

const NOT_FOUND_STATUSES = new Set([400, 404])
const PHONE_PATTERN = /^\d{10,11}$/
const CEP_PATTERN = /^\d{8}$/
const CMUN_PATTERN = /^\d{7}$/
const ABROAD_UF = 'EX'

/** Upstream waits up to 5 s; a retry would double the user's wait. */
const REQUEST_OPTIONS = { timeout_ms: 6000, retries: 0 }

/**
 * `GET /cnpj/v1/{cnpj}` mapped to the public company data. Returns null when
 * the CNPJ does not exist (400/404) and throws CnpjServiceUnavailableError on
 * any other failure (5xx, timeout, network), never a 500 in our API.
 */
export async function fetch_cnpj(
  cnpj: string,
  provider: BrasilApiProvider = brasil_api
): Promise<CnpjLookupResult | null> {
  let company: BrasilApiCnpj
  try {
    company = await provider.get<BrasilApiCnpj>(
      `/cnpj/v1/${cnpj}`,
      REQUEST_OPTIONS
    )
  } catch (error) {
    if (
      error instanceof BrasilApiError &&
      error.status !== null &&
      NOT_FOUND_STATUSES.has(error.status)
    ) {
      return null
    }
    throw new CnpjServiceUnavailableError({ cause: error })
  }
  return map_company(cnpj, company)
}

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function matching_digits(value: unknown, pattern: RegExp): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const digits = String(value).replace(/\D/g, '')
  return pattern.test(digits) ? digits : null
}

function map_company(cnpj: string, company: BrasilApiCnpj): CnpjLookupResult {
  const uf = text(company.uf)
  return {
    cnpj: matching_digits(company.cnpj, /^\d{14}$/) ?? cnpj,
    razao_social: text(company.razao_social) ?? '',
    nome_fantasia: text(company.nome_fantasia),
    email: text(company.email)?.toLowerCase() ?? null,
    telefone: matching_digits(company.ddd_telefone_1, PHONE_PATTERN),
    cep: matching_digits(company.cep, CEP_PATTERN),
    logradouro: text(company.logradouro),
    numero: text(company.numero),
    complemento: text(company.complemento),
    bairro: text(company.bairro),
    cidade: text(company.municipio),
    estado: uf && uf.toUpperCase() !== ABROAD_UF ? uf : null,
    cmun: matching_digits(company.codigo_municipio_ibge, CMUN_PATTERN),
  }
}
