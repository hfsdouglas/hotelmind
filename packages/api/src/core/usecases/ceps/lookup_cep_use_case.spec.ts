import { beforeEach, describe, expect, it } from 'vitest'
import {
  CepInvalidError,
  CepNotFoundError,
  CepServiceUnavailableError,
} from '@/core/errors/cep_errors'
import { InMemoryCepAddressRepository } from '@/core/repositories/ceps/in-memory/in_memory_cep_address_repository'
import { FakeCepProvider } from '@/core/services/in-memory/fake_cep_provider'
import { LookupCepUseCase } from './lookup_cep_use_case'

const PAULISTA = {
  cep: '01310930',
  logradouro: 'Avenida Paulista',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  cmun: '3550308',
}

/** Full stored address row, with owner data the lookup must never return. */
function make_record(overrides: Record<string, unknown> = {}) {
  return {
    id: 'endereco-1',
    tabela: 'hospedes_enderecos',
    hotel_id: 'hotel-b',
    hospede_id: 'hospede-b-1',
    nome_completo: 'Joana Hóspede do Hotel B',
    numero_documento: '52998224725',
    numero_endereco: '1578',
    complemento: 'Apto 91',
    pais_residencia: 'Brasil',
    estrangeiro: false,
    updated_at: new Date('2026-11-01T00:00:00.000Z'),
    ...PAULISTA,
    ...overrides,
  }
}

describe('LookupCepUseCase (provider first, system fallback only when unavailable)', () => {
  let repo: InMemoryCepAddressRepository
  let provider: FakeCepProvider
  let use_case: LookupCepUseCase

  beforeEach(() => {
    repo = new InMemoryCepAddressRepository()
    provider = new FakeCepProvider()
    use_case = new LookupCepUseCase(repo, provider)
  })

  describe('validation (CA10)', () => {
    it.each([
      ['123'],
      ['013109300'],
      ['ABCDE-FGH'],
      [''],
    ])('rejects %j with CepInvalidError and calls nothing', async cep => {
      await expect(use_case.execute(cep)).rejects.toThrow(CepInvalidError)
      expect(provider.calls).toHaveLength(0)
      expect(repo.calls).toHaveLength(0)
    })

    it('uses the message "CEP deve ter 8 dígitos."', async () => {
      await expect(use_case.execute('123')).rejects.toThrow(
        'CEP deve ter 8 dígitos.'
      )
    })

    it('accepts a CEP with hyphen and sends the 8 digits to the provider', async () => {
      provider.set_result(PAULISTA)

      await use_case.execute('01310-930')

      expect(provider.calls).toEqual(['01310930'])
    })
  })

  describe('provider available', () => {
    it('returns the provider address with source "brasil_api" and never reads the system addresses, even when the CEP is saved (CA04)', async () => {
      repo.items.push(make_record({ logradouro: 'Av. Paulista (salvo)' }))
      provider.set_result(PAULISTA)

      const result = await use_case.execute('01310930')

      expect(result).toStrictEqual({ ...PAULISTA, source: 'brasil_api' })
      expect(provider.calls).toEqual(['01310930'])
      expect(repo.calls).toHaveLength(0)
    })

    it('calls the provider on every lookup (no server cache)', async () => {
      provider.set_result(PAULISTA)

      await use_case.execute('01310930')
      await use_case.execute('01310930')

      expect(provider.calls).toEqual(['01310930', '01310930'])
    })

    it('keeps null street, neighborhood and cmun from the provider', async () => {
      provider.set_result({
        cep: '35500000',
        logradouro: null,
        bairro: null,
        cidade: 'Divinópolis',
        estado: 'MG',
        cmun: null,
      })

      const result = await use_case.execute('35500000')

      expect(result).toStrictEqual({
        cep: '35500000',
        logradouro: null,
        bairro: null,
        cidade: 'Divinópolis',
        estado: 'MG',
        cmun: null,
        source: 'brasil_api',
      })
    })

    it('throws CepNotFoundError when the provider finds nothing, without the fallback even if the CEP is saved (CA09)', async () => {
      repo.items.push(make_record())
      provider.set_result(null)

      await expect(use_case.execute('01310930')).rejects.toThrow(
        CepNotFoundError
      )
      await expect(use_case.execute('01310930')).rejects.toThrow(
        'CEP não encontrado.'
      )
      expect(repo.calls).toHaveLength(0)
    })
  })

  describe('provider unavailable: system fallback', () => {
    beforeEach(() => provider.set_unavailable())

    it('returns the saved address with source "system" (CA05)', async () => {
      repo.items.push(make_record())

      const result = await use_case.execute('01310930')

      expect(result).toStrictEqual({ ...PAULISTA, source: 'system' })
      expect(provider.calls).toEqual(['01310930'])
      expect(repo.calls).toEqual(['01310930'])
    })

    it('never returns owner data of another hotel: exactly the 6 address keys plus source (CA06)', async () => {
      repo.items.push(
        make_record({ id: 'endereco-a', hotel_id: 'hotel-a', cep: '30140071' }),
        make_record()
      )

      const result = await use_case.execute('01310930')

      expect(result).toStrictEqual({
        cep: '01310930',
        logradouro: 'Avenida Paulista',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        estado: 'SP',
        cmun: '3550308',
        source: 'system',
      })
      const serialized = JSON.stringify(result)
      for (const leaked of [
        'hotel-b',
        'hospede-b-1',
        'endereco-1',
        'Joana',
        '52998224725',
        '1578',
        'Apto 91',
      ]) {
        expect(serialized).not.toContain(leaked)
      }
    })

    it('finds addresses from every address table (reserva, parceiro, hotel)', async () => {
      for (const [tabela, cep] of [
        ['reservas_hospedes_enderecos', '11111111'],
        ['parceiros_enderecos', '22222222'],
        ['hoteis_enderecos', '33333333'],
      ]) {
        repo.items.push(make_record({ id: `e-${cep}`, tabela, cep }))
      }

      for (const cep of ['11111111', '22222222', '33333333']) {
        await expect(use_case.execute(cep)).resolves.toMatchObject({
          cep,
          source: 'system',
        })
      }
    })

    it('returns the most recently updated saved address', async () => {
      repo.items.push(
        make_record({
          id: 'antigo',
          logradouro: 'Av. Paulista (antigo)',
          updated_at: new Date('2025-01-01T00:00:00.000Z'),
        }),
        make_record({
          id: 'recente',
          logradouro: 'Avenida Paulista',
          updated_at: new Date('2026-11-20T00:00:00.000Z'),
        })
      )

      const result = await use_case.execute('01310930')

      expect(result.logradouro).toBe('Avenida Paulista')
    })

    it('throws CepServiceUnavailableError when only rows without cmun or marked estrangeiro exist (CA07)', async () => {
      repo.items.push(
        make_record({ id: 'sem-cmun', cmun: null }),
        make_record({ id: 'estrangeiro', estrangeiro: true })
      )

      await expect(use_case.execute('01310930')).rejects.toThrow(
        CepServiceUnavailableError
      )
      expect(repo.calls).toEqual(['01310930'])
    })

    it('throws CepServiceUnavailableError when the fallback is empty (CA08)', async () => {
      await expect(use_case.execute('00000000')).rejects.toThrow(
        CepServiceUnavailableError
      )
      await expect(use_case.execute('00000000')).rejects.toThrow(
        'Serviço de consulta de endereços indisponível no momento.'
      )
    })
  })
})
