import type { CnpjLookupResult } from '@hotelmind/contracts'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  CnpjInvalidError,
  CnpjNotFoundError,
  CnpjServiceUnavailableError,
} from '@/core/errors/cnpj_errors'
import { InMemoryCnpjLookupRepository } from '@/core/repositories/companies/in-memory/in_memory_cnpj_lookup_repository'
import { LookupCnpjUseCase } from './lookup_cnpj_use_case'

const FOUND_CNPJ = '19131243000197'
const NOT_FOUND_CNPJ = '11222333000181'

const COMPANY: CnpjLookupResult = {
  cnpj: FOUND_CNPJ,
  razao_social: 'EMPRESA EXEMPLO LTDA',
  nome_fantasia: 'Exemplo Hotéis',
  email: 'contato@exemplo.com.br',
  telefone: '1133334444',
  cep: '01311000',
  logradouro: 'Avenida Paulista',
  numero: 'S/N',
  complemento: 'Andar 10',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  cmun: '3550308',
}

const EXACT_KEYS = [
  'bairro',
  'cep',
  'cidade',
  'cmun',
  'cnpj',
  'complemento',
  'email',
  'estado',
  'logradouro',
  'nome_fantasia',
  'numero',
  'razao_social',
  'telefone',
]

describe('LookupCnpjUseCase', () => {
  let repo: InMemoryCnpjLookupRepository
  let use_case: LookupCnpjUseCase

  beforeEach(() => {
    repo = new InMemoryCnpjLookupRepository()
    use_case = new LookupCnpjUseCase(repo)
  })

  describe('validation (CA04)', () => {
    it.each([
      ['13 digits', '1913124300019'],
      ['15 digits', '191312430001970'],
      ['letters', '1913124300019A'],
      ['all digits equal', '11111111111111'],
      ['invalid check digit', '19131243000198'],
      ['empty', ''],
    ])('rejects %s with CnpjInvalidError and looks up nothing', async (_label, cnpj) => {
      await expect(use_case.execute(cnpj)).rejects.toThrow(CnpjInvalidError)
      expect(repo.calls).toHaveLength(0)
    })

    it('uses the message "CNPJ inválido."', async () => {
      await expect(use_case.execute('19131243000198')).rejects.toThrow(
        'CNPJ inválido.'
      )
    })
  })

  describe('mask (CA05)', () => {
    it('accepts a masked CNPJ and looks up the 14 digits', async () => {
      repo.set_result(FOUND_CNPJ, COMPANY)

      const result = await use_case.execute('19.131.243/0001-97')

      expect(repo.calls).toEqual([FOUND_CNPJ])
      expect(result).toStrictEqual(COMPANY)
    })

    it('ignores surrounding whitespace', async () => {
      repo.set_result(FOUND_CNPJ, COMPANY)

      await use_case.execute(` ${FOUND_CNPJ} `)

      expect(repo.calls).toEqual([FOUND_CNPJ])
    })
  })

  it('returns the company found (CA01)', async () => {
    repo.set_result(FOUND_CNPJ, COMPANY)

    const result = await use_case.execute(FOUND_CNPJ)

    expect(result).toStrictEqual(COMPANY)
  })

  it('keeps null fields as null', async () => {
    const sparse: CnpjLookupResult = {
      ...COMPANY,
      nome_fantasia: null,
      email: null,
      telefone: null,
      estado: null,
    }
    repo.set_result(FOUND_CNPJ, sparse)

    const result = await use_case.execute(FOUND_CNPJ)

    expect(result).toStrictEqual(sparse)
  })

  it('returns exactly the CnpjLookupResult keys, even if the repository returns more (CA01, RF03)', async () => {
    repo.set_result(FOUND_CNPJ, {
      ...COMPANY,
      qsa: [{ nome_socio: 'Sócio Secreto' }],
      cnae_fiscal: 5510801,
      regime_tributario: [],
      hotel_id: 'hotel-b',
    } as never)

    const result = await use_case.execute(FOUND_CNPJ)

    expect(Object.keys(result).sort()).toEqual(EXACT_KEYS)
    expect(result).toStrictEqual(COMPANY)
  })

  it('calls the repository on every lookup (no server cache)', async () => {
    repo.set_result(FOUND_CNPJ, COMPANY)

    await use_case.execute(FOUND_CNPJ)
    await use_case.execute(FOUND_CNPJ)

    expect(repo.calls).toEqual([FOUND_CNPJ, FOUND_CNPJ])
  })

  it('throws CnpjNotFoundError with "CNPJ não encontrado." when the CNPJ does not exist (CA06)', async () => {
    const promise = use_case.execute(NOT_FOUND_CNPJ)

    await expect(promise).rejects.toThrow(CnpjNotFoundError)
    await expect(promise).rejects.toThrow('CNPJ não encontrado.')
    expect(repo.calls).toEqual([NOT_FOUND_CNPJ])
  })

  it('propagates CnpjServiceUnavailableError (CA06)', async () => {
    repo.set_unavailable()
    const promise = use_case.execute(FOUND_CNPJ)

    await expect(promise).rejects.toThrow(CnpjServiceUnavailableError)
    await expect(promise).rejects.toThrow(
      'Serviço de consulta de CNPJ indisponível no momento.'
    )
  })
})
