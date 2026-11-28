import { beforeEach, describe, expect, it } from 'vitest'
import {
  CepInvalidError,
  CepNotFoundError,
  CepServiceUnavailableError,
} from '@/core/errors/cep_errors'
import { InMemoryCepLookupRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_cep_lookup_repository'
import { LookupCepUseCase } from './lookup_cep_use_case'

const PAULISTA = {
  cep: '01310930',
  logradouro: 'Avenida Paulista',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  cmun: '3550308',
}

describe('LookupCepUseCase', () => {
  let repo: InMemoryCepLookupRepository
  let use_case: LookupCepUseCase

  beforeEach(() => {
    repo = new InMemoryCepLookupRepository()
    use_case = new LookupCepUseCase(repo)
  })

  describe('validation (CA10)', () => {
    it.each([
      ['123'],
      ['013109300'],
      ['ABCDE-FGH'],
      [''],
    ])('rejects %j with CepInvalidError and looks up nothing', async cep => {
      await expect(use_case.execute(cep)).rejects.toThrow(CepInvalidError)
      expect(repo.calls).toHaveLength(0)
    })

    it('uses the message "CEP deve ter 8 dígitos."', async () => {
      await expect(use_case.execute('123')).rejects.toThrow(
        'CEP deve ter 8 dígitos.'
      )
    })

    it('accepts a CEP with hyphen and looks up the 8 digits', async () => {
      repo.set_result({ ...PAULISTA, source: 'brasil_api' })

      await use_case.execute(' 01310-930 ')

      expect(repo.calls).toEqual(['01310930'])
    })
  })

  it.each([
    ['brasil_api'],
    ['system'],
  ] as const)('returns the address found with source "%s"', async source => {
    repo.set_result({ ...PAULISTA, source })

    const result = await use_case.execute('01310930')

    expect(result).toStrictEqual({ ...PAULISTA, source })
  })

  it('returns exactly the 6 address keys plus source, even if the repository returns more', async () => {
    repo.set_result({
      ...PAULISTA,
      source: 'system',
      hotel_id: 'hotel-b',
      numero: '1578',
    } as never)

    const result = await use_case.execute('01310930')

    expect(result).toStrictEqual({ ...PAULISTA, source: 'system' })
  })

  it('calls the repository on every lookup (no server cache)', async () => {
    repo.set_result({ ...PAULISTA, source: 'brasil_api' })

    await use_case.execute('01310930')
    await use_case.execute('01310930')

    expect(repo.calls).toEqual(['01310930', '01310930'])
  })

  it('throws CepNotFoundError when the CEP does not exist (CA09)', async () => {
    repo.set_result(null)

    await expect(use_case.execute('01310930')).rejects.toThrow(CepNotFoundError)
    await expect(use_case.execute('01310930')).rejects.toThrow(
      'CEP não encontrado.'
    )
  })

  it('propagates CepServiceUnavailableError (CA08)', async () => {
    repo.set_unavailable()

    await expect(use_case.execute('00000000')).rejects.toThrow(
      CepServiceUnavailableError
    )
    await expect(use_case.execute('00000000')).rejects.toThrow(
      'Serviço de consulta de endereços indisponível no momento.'
    )
  })
})
