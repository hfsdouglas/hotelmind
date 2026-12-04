import type { CnpjLookupResult } from '@hotelmind/contracts'
import { validar_cnpj } from '@/core/entities/parceiro_comercial'
import { CnpjInvalidError, CnpjNotFoundError } from '@/core/errors/cnpj_errors'
import type { ICnpjLookupRepository } from '@/core/repositories/companies/cnpj_lookup.repository'

const CNPJ_PATTERN = /^(\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/

/**
 * Validates the CNPJ (format and check digits) and resolves it through the
 * lookup repository. Throws CnpjInvalidError, CnpjNotFoundError or
 * CnpjServiceUnavailableError.
 */
export class LookupCnpjUseCase {
  constructor(private readonly cnpj_lookup: ICnpjLookupRepository) {}

  async execute(raw_cnpj: string): Promise<CnpjLookupResult> {
    const cnpj = (raw_cnpj ?? '').trim()
    if (!CNPJ_PATTERN.test(cnpj) || !validar_cnpj(cnpj)) {
      throw new CnpjInvalidError()
    }

    const result = await this.cnpj_lookup.lookup(cnpj.replace(/\D/g, ''))
    if (!result) throw new CnpjNotFoundError()
    return pick_result(result)
  }
}

/** Explicit projection: only the public CnpjLookupResult keys. */
function pick_result(result: CnpjLookupResult): CnpjLookupResult {
  return {
    cnpj: result.cnpj,
    razao_social: result.razao_social,
    nome_fantasia: result.nome_fantasia,
    email: result.email,
    telefone: result.telefone,
    cep: result.cep,
    logradouro: result.logradouro,
    numero: result.numero,
    complemento: result.complemento,
    bairro: result.bairro,
    cidade: result.cidade,
    estado: result.estado,
    cmun: result.cmun,
  }
}
