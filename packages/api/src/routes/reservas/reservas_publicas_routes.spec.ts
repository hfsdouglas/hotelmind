import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HotelTema } from '@/core/entities/hotel_tema'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryHotelAddressRepository } from '@/core/repositories/hotel_addresses/in-memory/in_memory_hotel_address_repository'
import { InMemoryHotelRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_repository'
import { InMemoryHotelTemaRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_tema_repository'
import { InMemoryPartnerAddressRepository } from '@/core/repositories/partner_addresses/in-memory/in_memory_partner_address_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { FakeCepFetcher } from '@/http/brasil_api/in-memory/fake_cep_fetcher'
import { setRateLimit } from '@/plugins/rate_limit_plugin'
import { reservas_publicas_routes } from './reservas_publicas_routes'

const HOTEL_ID = 'hotel-fnrh-123'

let reservas_repo: InMemoryReservaRepository
let hospedes_repo: InMemoryReservaHospedeRepository
let hotels_repo: InMemoryHotelRepository
let temas_repo: InMemoryHotelTemaRepository
let guests_repo: InMemoryGuestRepository
let guest_addresses: InMemoryGuestAddressRepository
/** Saved addresses the CEP fallback reads (partner table stands for any table). */
let cep_repo: InMemoryPartnerAddressRepository
let hotel_addresses: InMemoryHotelAddressRepository
let cep_fetcher: FakeCepFetcher

vi.mock('@/lib/prisma', () => ({ db: {} }))

vi.mock(
  '@/core/repositories/reservas/implementation/postgres_reserva_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresReservaRepository: vi.fn(function () {
      return reservas_repo
    }),
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresReservaHospedeRepository: vi.fn(function () {
      return hospedes_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/hotels/implementation/postgres_hotel_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresHotelRepository: vi.fn(function () {
      return hotels_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/hotels/implementation/postgres_hotel_tema_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresHotelTemaRepository: vi.fn(function () {
      return temas_repo
    }),
  })
)

vi.mock('@/http/brasil_api/fetch_cep', () => ({
  fetch_cep: vi.fn((cep: string) => cep_fetcher.fetch(cep)),
}))

vi.mock(
  '@/core/repositories/guests/implementation/postgres_guest_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresGuestRepository: vi.fn(function () {
      return guests_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/guest_addresses/implementation/postgres_guest_address_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresGuestAddressRepository: vi.fn(function () {
      return guest_addresses
    }),
  })
)

vi.mock(
  '@/core/repositories/partner_addresses/implementation/postgres_partner_address_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresPartnerAddressRepository: vi.fn(function () {
      return cep_repo
    }),
  })
)

vi.mock(
  '@/core/repositories/hotel_addresses/implementation/postgres_hotel_address_repository',
  () => ({
    // biome-ignore lint/complexity/useArrowFunction: constructor function for new operator
    PostgresHotelAddressRepository: vi.fn(function () {
      return hotel_addresses
    }),
  })
)

async function build_app(): Promise<FastifyInstance> {
  const app = fastify().withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  setRateLimit(app)
  await app.register(reservas_publicas_routes)
  await app.ready()

  return app
}

/** Complete public FNRH ficha (Rev. 2: every save validates the whole ficha). */
const FICHA_PUBLICA = {
  nome_completo: 'Marcos Braz Junior',
  nacionalidade: 'Brasileira',
  data_nascimento: '1985-05-20',
  sexo: 'Masculino',
  profissao: 'Engenheiro',
  tipo_documento: 'rg',
  numero_documento: '12345678',
  logradouro: 'Avenida Paulista',
  cidade: 'São Paulo',
  estado: 'SP',
  telefone: '11999998888',
  motivo_viagem: 'Lazer',
  meio_transporte: 'Avião',
}

describe('Reservas Públicas (FNRH) Routes', () => {
  let app: FastifyInstance

  beforeEach(async () => {
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    hotels_repo = new InMemoryHotelRepository()
    temas_repo = new InMemoryHotelTemaRepository()
    cep_repo = new InMemoryPartnerAddressRepository()
    hotel_addresses = new InMemoryHotelAddressRepository()
    cep_fetcher = new FakeCepFetcher()

    app = await build_app()
  })

  async function seed_reserva_publica(
    token = 'token-valido-1234567890abcdef',
    quantidade_adultos = 2
  ) {
    return reservas_repo.create({
      hotel_id: HOTEL_ID,
      codigo: `RES-${reservas_repo.items.length + 1}`,
      titular_nome: 'Marcos Braz',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: '2026-12-01',
      check_out: '2099-12-10',
      quantidade_adultos,
      quantidade_criancas: 0,
      valor_total: '500.00',
      detalhamento_diarias: [],
      token_fnrh: token,
      token_fnrh_ativo: true,
      status: 'confirmada',
    })
  }

  /** Links a new guest of the hotel to a position (pivot row). */
  async function link_guest(
    reserva_id: string,
    posicao: number,
    data: {
      nome_completo: string
      tipo_documento?: 'rg'
      numero_documento?: string
    }
  ) {
    const guest = await guests_repo.create(HOTEL_ID, data)
    await hospedes_repo.create({
      hotel_id: HOTEL_ID,
      reserva_id,
      hospede_id: guest.id,
      posicao,
      ficha_status: 'pendente',
      preenchido_por: null,
      preenchido_em: null,
    })
    return guest
  }

  function put_ficha(token: string, posicao: number, payload: object) {
    return app.inject({
      method: 'PUT',
      url: `/reservas/publico/${token}/hospedes/${posicao}`,
      payload,
    })
  }

  it('GET /reservas/publico/:token retorna visão pública sem autenticação', async () => {
    const reserva = await seed_reserva_publica(
      'token-valido-1234567890abcdef',
      1
    )

    const response = await app.inject({
      method: 'GET',
      url: `/reservas/publico/${reserva.token_fnrh}`,
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.titular_nome).toBe('Marcos Braz')
    expect(body.total_hospedes).toBe(1)
    expect(body.hospedes).toHaveLength(1)
  })

  it('GET /reservas/publico/:token devolve as posições vazias com id null e a vinculada com os dados do cadastro (Rev. 1, CA22)', async () => {
    const reserva = await seed_reserva_publica()
    const guest = await link_guest(reserva.id, 1, {
      nome_completo: 'Marcos Braz',
    })

    const response = await app.inject({
      method: 'GET',
      url: `/reservas/publico/${reserva.token_fnrh}`,
    })

    expect(response.statusCode).toBe(200)
    const { hospedes } = response.json()
    expect(hospedes).toHaveLength(2)
    expect(hospedes[0]).toMatchObject({
      posicao: 1,
      hospede_id: guest.id,
      nome_completo: 'Marcos Braz',
      ficha_status: 'pendente',
    })
    expect(hospedes[1]).toMatchObject({
      posicao: 2,
      id: null,
      hospede_id: null,
      ficha_status: 'pendente',
      nome_completo: null,
      endereco_estrangeiro: false,
    })
  })

  it('GET /reservas/publico/:token retorna 404 para token inexistente ou inativo', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/reservas/publico/token-inexistente',
    })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toHaveProperty('message')
  })

  describe('PUT /reservas/publico/:token/hospedes/:posicao (Rev. 1/Rev. 2)', () => {
    const TOKEN = 'token-valido-1234567890abcdef'

    it('posição vazia: cria o hóspede e responde 200 com a ficha preenchida por cliente (CA19)', async () => {
      await seed_reserva_publica(TOKEN)

      const response = await put_ficha(TOKEN, 2, FICHA_PUBLICA)

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body).toMatchObject({
        posicao: 2,
        nome_completo: 'Marcos Braz Junior',
        ficha_status: 'preenchida',
        preenchido_por: 'cliente',
      })
      expect(body.id).toEqual(expect.any(String))
      const { data } = await guests_repo.list(HOTEL_ID, {
        pagina: 1,
        limite: 50,
      })
      expect(body.hospede_id).toBe(data[0].id)
    })

    it('posição vinculada: atualiza o cadastro do hóspede vinculado (CA20)', async () => {
      const reserva = await seed_reserva_publica(TOKEN)
      const guest = await link_guest(reserva.id, 1, {
        nome_completo: 'Marcos Antigo',
      })

      const response = await put_ficha(TOKEN, 1, FICHA_PUBLICA)

      expect(response.statusCode).toBe(200)
      expect(response.json().hospede_id).toBe(guest.id)
      expect(await guests_repo.find_by_id(HOTEL_ID, guest.id)).toMatchObject({
        nome_completo: 'Marcos Braz Junior',
      })
    })

    it('ficha incompleta → 400 com as mensagens e nada é gravado (CA27)', async () => {
      await seed_reserva_publica(TOKEN)

      const response = await put_ficha(TOKEN, 1, {
        nome_completo: 'Marcos Braz Junior',
        nacionalidade: 'Brasileira',
      })

      expect(response.statusCode).toBe(400)
      expect(response.json().message).toMatch(/obrigat/i)
      expect(hospedes_repo.items).toHaveLength(0)
      expect(guest_addresses.items).toHaveLength(0)
      expect(
        (await guests_repo.list(HOTEL_ID, { pagina: 1, limite: 50 })).meta.total
      ).toBe(0)
    })

    it('aceita concluir no payload e o ignora (CA27)', async () => {
      await seed_reserva_publica(TOKEN)

      const response = await put_ficha(TOKEN, 1, {
        ...FICHA_PUBLICA,
        concluir: false,
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().ficha_status).toBe('preenchida')
    })

    it('responde 409 quando o hóspede já está em outra posição da reserva (CA21)', async () => {
      const reserva = await seed_reserva_publica(TOKEN)
      await link_guest(reserva.id, 1, {
        nome_completo: 'Marcos Braz',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      const response = await put_ficha(TOKEN, 2, FICHA_PUBLICA)

      expect(response.statusCode).toBe(409)
      expect(response.json()).toEqual({
        message: 'Este hóspede já está em outra posição da reserva.',
      })
      expect(hospedes_repo.items).toHaveLength(1)
    })

    it('responde 409 ao trocar o documento para o de outro hóspede do hotel (CA21)', async () => {
      const reserva = await seed_reserva_publica(TOKEN)
      await link_guest(reserva.id, 1, {
        nome_completo: 'Marcos Antigo',
        tipo_documento: 'rg',
        numero_documento: '99999999',
      })
      await guests_repo.create(HOTEL_ID, {
        nome_completo: 'Dono do Documento',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      const response = await put_ficha(TOKEN, 1, FICHA_PUBLICA)

      expect(response.statusCode).toBe(409)
      expect(response.json()).toEqual({
        message: 'Já existe hóspede com este documento.',
      })
      expect(hospedes_repo.items[0].ficha_status).toBe('pendente')
    })

    it('isolamento: documento igual de outro hotel não é vinculado', async () => {
      await seed_reserva_publica(TOKEN)
      const de_outro = await guests_repo.create('hotel-outro', {
        nome_completo: 'Outro Hotel',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      const response = await put_ficha(TOKEN, 1, FICHA_PUBLICA)

      expect(response.statusCode).toBe(200)
      expect(response.json().hospede_id).not.toBe(de_outro.id)
      expect(
        await guests_repo.find_by_id('hotel-outro', de_outro.id)
      ).toMatchObject({ nome_completo: 'Outro Hotel' })
    })
  })

  describe('tema do hotel em GET /reservas/publico/:token', () => {
    const HOTEL_OUTRO = 'hotel-outro-456'
    const LOGO = 'data:image/png;base64,iVBORw0KGgo='

    function make_tema(
      hotel_id: string,
      overrides: Partial<ConstructorParameters<typeof HotelTema>[0]> = {}
    ) {
      return new HotelTema({
        id: `tema-${hotel_id}`,
        hotel_id,
        logo_principal: LOGO,
        logo_escuro: 'data:image/png;base64,ESCURO',
        favicon: 'data:image/png;base64,FAVICON',
        cor_primaria: '#7c3aed',
        cor_secundaria: '#64748b',
        cor_fundo: '#fdf4ff',
        cor_superficie: '#faf5ff',
        cor_texto_principal: '#1e1b4b',
        cor_texto_secundario: '#475569',
        cor_destaque: '#f59e0b',
        ...overrides,
      })
    }

    async function seed_reserva(hotel_id: string, token: string) {
      const reserva = await reservas_repo.create({
        hotel_id,
        codigo: `RES-${reservas_repo.items.length + 1}`,
        titular_nome: 'Marcos Braz',
        quarto_id: 'q1',
        regime_alimentacao_id: 'r1',
        check_in: '2026-12-01',
        check_out: '2099-12-10',
        quantidade_adultos: 1,
        quantidade_criancas: 0,
        valor_total: '500.00',
        detalhamento_diarias: [],
        token_fnrh: token,
        token_fnrh_ativo: true,
        status: 'confirmada',
      })
      return reserva
    }

    it('retorna somente os 8 campos públicos do tema, removendo logo_escuro e favicon', async () => {
      await temas_repo.save(make_tema(HOTEL_ID))
      await seed_reserva(HOTEL_ID, 'token-tema-1234567890abcdef')

      const response = await app.inject({
        method: 'GET',
        url: '/reservas/publico/token-tema-1234567890abcdef',
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().tema).toEqual({
        logo_principal: LOGO,
        cor_primaria: '#7c3aed',
        cor_secundaria: '#64748b',
        cor_fundo: '#fdf4ff',
        cor_superficie: '#faf5ff',
        cor_texto_principal: '#1e1b4b',
        cor_texto_secundario: '#475569',
        cor_destaque: '#f59e0b',
      })
      for (const chave of [
        'id',
        'hotel_id',
        'created_at',
        'updated_at',
        'logo_escuro',
        'favicon',
      ]) {
        expect(response.json().tema).not.toHaveProperty(chave)
      }
    })

    it('retorna tema null quando o hotel não tem tema', async () => {
      await seed_reserva(HOTEL_ID, 'token-sem-tema-1234567890abc')

      const response = await app.inject({
        method: 'GET',
        url: '/reservas/publico/token-sem-tema-1234567890abc',
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().tema).toBeNull()
    })

    it('isola o tema por hotel: cada token recebe somente a cor do seu hotel', async () => {
      await temas_repo.save(make_tema(HOTEL_ID))
      await temas_repo.save(
        make_tema(HOTEL_OUTRO, {
          cor_primaria: '#16a34a',
          logo_principal: null,
        })
      )
      await seed_reserva(HOTEL_ID, 'token-hotel-a-1234567890abc')
      await seed_reserva(HOTEL_OUTRO, 'token-hotel-b-1234567890abc')

      const resposta_a = await app.inject({
        method: 'GET',
        url: '/reservas/publico/token-hotel-a-1234567890abc',
      })
      const resposta_b = await app.inject({
        method: 'GET',
        url: '/reservas/publico/token-hotel-b-1234567890abc',
      })

      expect(resposta_a.json().tema.cor_primaria).toBe('#7c3aed')
      expect(resposta_b.json().tema.cor_primaria).toBe('#16a34a')
      expect(resposta_b.json().tema.logo_principal).toBeNull()
      expect(JSON.stringify(resposta_a.json())).not.toContain('#16a34a')
      expect(JSON.stringify(resposta_b.json())).not.toContain('#7c3aed')
    })

    it('retorna 404 sem tema para token desconhecido', async () => {
      await temas_repo.save(make_tema(HOTEL_ID))

      const response = await app.inject({
        method: 'GET',
        url: '/reservas/publico/token-desconhecido',
      })

      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({
        message: 'Link de preenchimento da FNRH inválido ou expirado.',
      })
      expect(response.json()).not.toHaveProperty('tema')
    })
  })

  describe('endereço da ficha pública: endereco_estrangeiro e cmun', () => {
    const TOKEN = 'token-ficha-cep-1234567890abcdef'

    async function seed_reserva() {
      const reserva = await reservas_repo.create({
        hotel_id: HOTEL_ID,
        codigo: 'RES-CEP-0001',
        titular_nome: 'Marcos Braz',
        quarto_id: 'q1',
        regime_alimentacao_id: 'r1',
        check_in: '2026-12-01',
        check_out: '2099-12-10',
        quantidade_adultos: 1,
        quantidade_criancas: 0,
        valor_total: '500.00',
        detalhamento_diarias: [],
        token_fnrh: TOKEN,
        token_fnrh_ativo: true,
        status: 'confirmada',
      })
      return reserva
    }

    it('salva CEP só com dígitos, endereco_estrangeiro e cmun e devolve no GET público (CA01, CA12)', async () => {
      await seed_reserva()

      const salvo = await app.inject({
        method: 'PUT',
        url: `/reservas/publico/${TOKEN}/hospedes/1`,
        payload: {
          ...FICHA_PUBLICA,
          cep: '01310-930',
          endereco_estrangeiro: false,
          cmun: '3550308',
        },
      })

      expect(salvo.statusCode).toBe(200)
      expect(salvo.json()).toMatchObject({
        cep: '01310930',
        endereco_estrangeiro: false,
        cmun: '3550308',
      })

      const visao = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}`,
      })

      expect(visao.statusCode).toBe(200)
      expect(visao.json().hospedes[0]).toMatchObject({
        cep: '01310930',
        endereco_estrangeiro: false,
        cmun: '3550308',
      })
    })

    it('mantém o código postal estrangeiro e salva cmun como null (CA03, CA11)', async () => {
      await seed_reserva()

      const response = await app.inject({
        method: 'PUT',
        url: `/reservas/publico/${TOKEN}/hospedes/1`,
        payload: {
          ...FICHA_PUBLICA,
          nome_completo: 'John Smith',
          logradouro: undefined,
          cidade: undefined,
          estado: undefined,
          cep: 'SW1A 1AA',
          pais_residencia: 'Reino Unido',
          endereco_estrangeiro: true,
          cmun: '3550308',
        },
      })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({
        cep: 'SW1A 1AA',
        endereco_estrangeiro: true,
        cmun: null,
      })
    })

    it('responde 400 ao salvar a ficha sem nome completo e não grava nada', async () => {
      await seed_reserva()
      const { nome_completo: _omit, ...sem_nome } = FICHA_PUBLICA

      const response = await app.inject({
        method: 'PUT',
        url: `/reservas/publico/${TOKEN}/hospedes/1`,
        payload: { ...sem_nome, cep: '01310930' },
      })

      expect(response.statusCode).toBe(400)
      expect(guest_addresses.items).toHaveLength(0)
      expect(hospedes_repo.items).toHaveLength(0)
    })

    it.each([
      ['CEP brasileiro com 7 dígitos', { cep: '0131093' }],
      ['cmun inválido', { cep: '01310930', cmun: '35503' }],
    ])('responde 400 para %s (CA11)', async (_caso, extra) => {
      await seed_reserva()

      const response = await app.inject({
        method: 'PUT',
        url: `/reservas/publico/${TOKEN}/hospedes/1`,
        payload: { ...FICHA_PUBLICA, ...extra },
      })

      expect(response.statusCode).toBe(400)
      expect(hospedes_repo.items).toHaveLength(0)
    })
  })

  describe('GET /reservas/publico/:token/ceps/:cep', () => {
    const TOKEN = 'token-consulta-cep-1234567890ab'
    const PAULISTA = {
      cep: '01310930',
      logradouro: 'Avenida Paulista',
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
      'estado',
      'logradouro',
      'source',
    ]

    async function seed_reserva(
      overrides: {
        token_fnrh_ativo?: boolean
        check_in?: string
        check_out?: string
        status?: 'confirmada' | 'cancelada' | 'check_out'
      } = {}
    ) {
      return reservas_repo.create({
        hotel_id: HOTEL_ID,
        codigo: 'RES-CEP-0002',
        titular_nome: 'Marcos Braz',
        quarto_id: 'q1',
        regime_alimentacao_id: 'r1',
        check_in: overrides.check_in ?? '2026-12-01',
        check_out: overrides.check_out ?? '2099-12-10',
        quantidade_adultos: 1,
        quantidade_criancas: 0,
        valor_total: '500.00',
        detalhamento_diarias: [],
        token_fnrh: TOKEN,
        token_fnrh_ativo: overrides.token_fnrh_ativo ?? true,
        status: overrides.status ?? 'confirmada',
      })
    }

    it('responde 200 com o endereço do provedor sem autenticação JWT (token FNRH)', async () => {
      await seed_reserva()
      cep_fetcher.set_result(PAULISTA)

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/01310930`,
      })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toStrictEqual({
        ...PAULISTA,
        source: 'brasil_api',
      })
    })

    it('chama o provedor mesmo com o CEP salvo e não lê o fallback (CA04)', async () => {
      await seed_reserva()
      cep_repo.items.push({
        id: 'salvo',
        hotel_id: HOTEL_ID,
        estrangeiro: false,
        updated_at: new Date('2026-11-01T00:00:00.000Z'),
        ...PAULISTA,
        logradouro: 'Av. Paulista (salvo)',
      })
      cep_fetcher.set_result(PAULISTA)

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/01310930`,
      })

      expect(response.statusCode).toBe(200)
      expect(response.json().source).toBe('brasil_api')
      expect(cep_repo.calls).toHaveLength(0)
    })

    it('indisponível: devolve endereço de outro hotel com exatamente as 7 chaves públicas (CA05, CA06)', async () => {
      await seed_reserva()
      cep_fetcher.set_unavailable()
      cep_repo.items.push({
        id: 'endereco-outro-hotel',
        tabela: 'hospedes_enderecos',
        hotel_id: 'hotel-outro-456',
        hospede_id: 'hospede-outro',
        nome_completo: 'Joana Outro Hotel',
        numero_documento: '52998224725',
        numero_endereco: '1578',
        complemento: 'Apto 91',
        estrangeiro: false,
        updated_at: new Date('2026-11-01T00:00:00.000Z'),
        ...PAULISTA,
      })

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/01310930`,
      })

      expect(response.statusCode).toBe(200)
      expect(Object.keys(response.json()).sort()).toEqual(EXACT_KEYS)
      expect(response.json().source).toBe('system')
      for (const vazado of [
        'hotel-outro-456',
        'hospede-outro',
        'Joana',
        '52998224725',
        '1578',
        'Apto 91',
      ]) {
        expect(response.body).not.toContain(vazado)
      }
    })

    it.each([
      ['inexistente', null],
      ['inativo', { token_fnrh_ativo: false }],
      [
        'expirado (após o check-out)',
        { check_in: '2026-01-01', check_out: '2026-01-05' },
      ],
      ['de reserva cancelada', { status: 'cancelada' as const }],
    ])('responde 404 para token %s e não consulta nada (CA10)', async (_caso, overrides) => {
      if (overrides) await seed_reserva(overrides)
      cep_repo.items.push({
        id: 'e1',
        hotel_id: HOTEL_ID,
        estrangeiro: false,
        updated_at: new Date('2026-11-01T00:00:00.000Z'),
        ...PAULISTA,
      })

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/01310930`,
      })

      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({
        message: 'Link de preenchimento da FNRH inválido ou expirado.',
      })
      expect(cep_fetcher.calls).toHaveLength(0)
      expect(cep_repo.calls).toHaveLength(0)
      expect(response.body).not.toContain('Avenida Paulista')
    })

    it('responde 400 para CEP inválido com token válido', async () => {
      await seed_reserva()

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/123`,
      })

      expect(response.statusCode).toBe(400)
      expect(cep_fetcher.calls).toHaveLength(0)
    })

    it('responde 404 { message } quando o provedor não encontra o CEP, sem fallback (CA09)', async () => {
      await seed_reserva()
      cep_fetcher.set_result(null)

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/99999999`,
      })

      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({ message: 'CEP não encontrado.' })
    })

    it('responde 503 { message } quando o serviço está indisponível e não há fallback (CA08)', async () => {
      await seed_reserva()
      cep_fetcher.set_unavailable()

      const response = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/00000000`,
      })

      expect(response.statusCode).toBe(503)
      expect(response.json()).toEqual({
        message: 'Serviço de consulta de endereços indisponível no momento.',
      })
    })

    it('limita a 20 requisições por minuto (RNF02)', async () => {
      await seed_reserva()
      cep_fetcher.set_result(PAULISTA)

      for (let i = 0; i < 20; i++) {
        const ok = await app.inject({
          method: 'GET',
          url: `/reservas/publico/${TOKEN}/ceps/01310930`,
        })
        expect(ok.statusCode).toBe(200)
      }
      const limitada = await app.inject({
        method: 'GET',
        url: `/reservas/publico/${TOKEN}/ceps/01310930`,
      })

      expect(limitada.statusCode).toBe(429)
    })
  })
})
