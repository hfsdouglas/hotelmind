import type { ReservaStatus } from '@hotelmind/contracts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CepInvalidError,
  CepNotFoundError,
  CepServiceUnavailableError,
} from '@/core/errors/cep_errors'
import { FnrhLinkInvalidoError } from '@/core/errors/reserva_errors'
import { InMemoryCepAddressRepository } from '@/core/repositories/ceps/in-memory/in_memory_cep_address_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { FakeCepProvider } from '@/core/services/in-memory/fake_cep_provider'
import { LookupFnrhCepUseCase } from './lookup_fnrh_cep_use_case'

const TOKEN = 'token-fnrh-cep-1234567890abcdef'
const PAULISTA = {
  cep: '01310930',
  logradouro: 'Avenida Paulista',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  cmun: '3550308',
}

describe('LookupFnrhCepUseCase', () => {
  let reservas_repo: InMemoryReservaRepository
  let cep_repo: InMemoryCepAddressRepository
  let provider: FakeCepProvider
  let use_case: LookupFnrhCepUseCase

  async function seed_reserva(
    overrides: {
      status?: ReservaStatus
      token_fnrh_ativo?: boolean
      check_in?: string
      check_out?: string
      hotel_id?: string
    } = {}
  ) {
    return reservas_repo.create({
      hotel_id: overrides.hotel_id ?? 'hotel-a',
      codigo: 'RES-CEP-1',
      titular_nome: 'Marcos Braz',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: overrides.check_in ?? '2026-12-01',
      check_out: overrides.check_out ?? '2026-12-10',
      quantidade_adultos: 1,
      quantidade_criancas: 0,
      valor_total: '500.00',
      detalhamento_diarias: [],
      token_fnrh: TOKEN,
      token_fnrh_ativo: overrides.token_fnrh_ativo ?? true,
      status: overrides.status ?? 'confirmada',
    })
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T12:00:00.000Z'))

    const hospedes_repo = new InMemoryReservaHospedeRepository()
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    cep_repo = new InMemoryCepAddressRepository()
    provider = new FakeCepProvider()
    use_case = new LookupFnrhCepUseCase(reservas_repo, cep_repo, provider)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns the provider address for a valid token (CA04)', async () => {
    await seed_reserva()
    cep_repo.items.push({
      id: 'salvo',
      hotel_id: 'hotel-a',
      estrangeiro: false,
      updated_at: new Date('2026-11-01T00:00:00.000Z'),
      ...PAULISTA,
      logradouro: 'Av. Paulista (salvo)',
    })
    provider.set_result(PAULISTA)

    const result = await use_case.execute({ token: TOKEN, cep: '01310-930' })

    expect(result).toStrictEqual({ ...PAULISTA, source: 'brasil_api' })
    expect(provider.calls).toEqual(['01310930'])
    expect(cep_repo.calls).toHaveLength(0)
  })

  it('falls back to saved addresses of any hotel when unavailable, returning only the 6 address keys plus source (CA05, CA06)', async () => {
    await seed_reserva({ hotel_id: 'hotel-a' })
    provider.set_unavailable()
    cep_repo.items.push({
      id: 'endereco-b',
      tabela: 'parceiros_enderecos',
      hotel_id: 'hotel-b',
      parceiro_id: 'parceiro-b',
      razao_social: 'Agência Hotel B Ltda',
      numero: '1000',
      complemento: 'Sala 12',
      estrangeiro: false,
      updated_at: new Date('2026-11-01T00:00:00.000Z'),
      ...PAULISTA,
    })

    const result = await use_case.execute({ token: TOKEN, cep: '01310930' })

    expect(result).toStrictEqual({ ...PAULISTA, source: 'system' })
  })

  it.each([
    ['an unknown token', async () => {}],
    [
      'an inactive token',
      async (seed: typeof seed_reserva) => seed({ token_fnrh_ativo: false }),
    ],
    [
      'a token after check-out',
      async (seed: typeof seed_reserva) =>
        seed({ check_in: '2026-11-28', check_out: '2026-12-01' }),
    ],
    [
      'a cancelled reservation',
      async (seed: typeof seed_reserva) => seed({ status: 'cancelada' }),
    ],
    [
      'a checked-out reservation',
      async (seed: typeof seed_reserva) => seed({ status: 'check_out' }),
    ],
  ])('throws FnrhLinkInvalidoError for %s and looks up nothing (CA10)', async (_case, arrange) => {
    await arrange(seed_reserva)
    cep_repo.items.push({
      id: 'e1',
      hotel_id: 'hotel-a',
      estrangeiro: false,
      updated_at: new Date('2026-11-01T00:00:00.000Z'),
      ...PAULISTA,
    })

    await expect(
      use_case.execute({ token: TOKEN, cep: '01310930' })
    ).rejects.toThrow(FnrhLinkInvalidoError)
    expect(provider.calls).toHaveLength(0)
    expect(cep_repo.calls).toHaveLength(0)
  })

  it('rejects an invalid CEP with CepInvalidError for a valid token', async () => {
    await seed_reserva()

    await expect(
      use_case.execute({ token: TOKEN, cep: '123' })
    ).rejects.toThrow(CepInvalidError)
    expect(provider.calls).toHaveLength(0)
  })

  it('throws CepNotFoundError when the provider finds nothing, without the fallback (CA09)', async () => {
    await seed_reserva()
    provider.set_result(null)

    await expect(
      use_case.execute({ token: TOKEN, cep: '99999999' })
    ).rejects.toThrow(CepNotFoundError)
    expect(cep_repo.calls).toHaveLength(0)
  })

  it('throws CepServiceUnavailableError when unavailable and the fallback is empty (CA08)', async () => {
    await seed_reserva()
    provider.set_unavailable()

    await expect(
      use_case.execute({ token: TOKEN, cep: '00000000' })
    ).rejects.toThrow(CepServiceUnavailableError)
  })
})
