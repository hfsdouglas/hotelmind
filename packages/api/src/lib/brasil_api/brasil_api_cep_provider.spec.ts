import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CepServiceUnavailableError } from '@/core/errors/cep_errors'
import type { IHttpClient } from '@/lib/http/http_client'
import {
  HttpNetworkError,
  HttpStatusError,
  HttpTimeoutError,
} from '@/lib/http/http_errors'
import { BrasilApiCepProvider } from './brasil_api_cep_provider'
import { BRASIL_API_BASE_URL, BrasilApiClient } from './brasil_api_client'

const ADDRESS_V2 = {
  cep: '01310930',
  state: 'SP',
  city: 'São Paulo',
  neighborhood: 'Bela Vista',
  street: 'Avenida Paulista',
  service: 'open-cep',
  timezoneName: 'America/Sao_Paulo',
  location: { type: 'Point', coordinates: {} },
  ibge: { city: '3550308', state: '35' },
}

function make_http() {
  const get = vi.fn()
  return { http: { get } as unknown as IHttpClient, get }
}

describe('BrasilApiCepProvider', () => {
  let get: ReturnType<typeof vi.fn>
  let provider: BrasilApiCepProvider

  beforeEach(() => {
    const stub = make_http()
    get = stub.get
    provider = new BrasilApiCepProvider(new BrasilApiClient(stub.http))
  })

  it('exports the public BrasilAPI base URL constant', () => {
    expect(BRASIL_API_BASE_URL).toBe('https://brasilapi.com.br/api')
  })

  it('requests {BRASIL_API_BASE_URL}/cep/v2/{cep} through the injected client (CA17)', async () => {
    get.mockResolvedValue(ADDRESS_V2)

    await provider.lookup('01310930')

    expect(get).toHaveBeenCalledTimes(1)
    expect(get.mock.calls[0][0]).toBe(`${BRASIL_API_BASE_URL}/cep/v2/01310930`)
  })

  it('uses the base URL given to BrasilApiClient', async () => {
    const stub = make_http()
    stub.get.mockResolvedValue(ADDRESS_V2)
    const custom = new BrasilApiCepProvider(
      new BrasilApiClient(stub.http, 'https://espelho.test/api')
    )

    await custom.lookup('01310930')

    expect(stub.get.mock.calls[0][0]).toBe(
      'https://espelho.test/api/cep/v2/01310930'
    )
  })

  describe('mapping (RF06)', () => {
    it('maps street, neighborhood, city, state and ibge.city', async () => {
      get.mockResolvedValue(ADDRESS_V2)

      const result = await provider.lookup('01310930')

      expect(result).toStrictEqual({
        cep: '01310930',
        logradouro: 'Avenida Paulista',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        estado: 'SP',
        cmun: '3550308',
      })
    })

    it('keeps null street and neighborhood as null', async () => {
      get.mockResolvedValue({ ...ADDRESS_V2, street: null, neighborhood: null })

      const result = await provider.lookup('01310930')

      expect(result).toMatchObject({ logradouro: null, bairro: null })
    })

    it.each([
      ['ibge missing', { ibge: undefined }],
      ['ibge.city missing', { ibge: { state: '35' } }],
      ['ibge.city null', { ibge: { city: null, state: '35' } }],
      ['ibge.city with 6 digits', { ibge: { city: '355030', state: '35' } }],
      ['ibge.city with 8 digits', { ibge: { city: '35503080', state: '35' } }],
      ['ibge.city with a letter', { ibge: { city: '35503O8', state: '35' } }],
    ])('sets cmun to null when %s', async (_case, overrides) => {
      get.mockResolvedValue({ ...ADDRESS_V2, ...overrides })

      const result = await provider.lookup('01310930')

      expect(result?.cmun).toBeNull()
      expect(result?.cidade).toBe('São Paulo')
    })
  })

  describe('errors', () => {
    it.each([
      [404],
      [400],
    ])('returns null on HttpStatusError %i (not found, CA09)', async status => {
      get.mockRejectedValue(
        new HttpStatusError(status, {
          name: 'NotFoundError',
          message: 'CEP NAO ENCONTRADO',
          type: 'service_error',
        })
      )

      await expect(provider.lookup('99999999')).resolves.toBeNull()
    })

    it.each([
      ['HttpStatusError 500', () => new HttpStatusError(500, {})],
      ['HttpStatusError 503', () => new HttpStatusError(503, {})],
      ['HttpTimeoutError', () => new HttpTimeoutError()],
      ['HttpNetworkError', () => new HttpNetworkError()],
    ])('turns %s into CepServiceUnavailableError (CA08, RNF05)', async (_case, make_error) => {
      get.mockRejectedValue(make_error())

      const lookup = provider.lookup('00000000')

      await expect(lookup).rejects.toBeInstanceOf(CepServiceUnavailableError)
      await expect(lookup).rejects.toThrow(
        'Serviço de consulta de endereços indisponível no momento.'
      )
    })
  })
})
