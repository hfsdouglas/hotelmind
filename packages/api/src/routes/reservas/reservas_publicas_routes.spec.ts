import { type FastifyInstance, fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HotelTema } from '@/core/entities/hotel_tema'
import { InMemoryHotelRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_repository'
import { InMemoryHotelTemaRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_tema_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { setRateLimit } from '@/plugins/rate_limit_plugin'
import { reservas_publicas_routes } from './reservas_publicas_routes'

const HOTEL_ID = 'hotel-fnrh-123'

let reservas_repo: InMemoryReservaRepository
let hospedes_repo: InMemoryReservaHospedeRepository
let hotels_repo: InMemoryHotelRepository
let temas_repo: InMemoryHotelTemaRepository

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

async function build_app(): Promise<FastifyInstance> {
  const app = fastify().withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  setRateLimit(app)
  await app.register(reservas_publicas_routes)
  await app.ready()

  return app
}

describe('Reservas Públicas (FNRH) Routes', () => {
  let app: FastifyInstance

  beforeEach(async () => {
    hospedes_repo = new InMemoryReservaHospedeRepository()
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    hotels_repo = new InMemoryHotelRepository()
    temas_repo = new InMemoryHotelTemaRepository()

    app = await build_app()
  })

  it('GET /reservas/publico/:token retorna visão pública sem autenticação', async () => {
    const reserva = await reservas_repo.create({
      hotel_id: HOTEL_ID,
      codigo: 'RES-000001',
      titular_nome: 'Marcos Braz',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: '2026-12-01',
      check_out: '2026-12-10',
      quantidade_adultos: 1,
      quantidade_criancas: 0,
      valor_total: '500.00',
      detalhamento_diarias: [],
      token_fnrh: 'token-valido-1234567890abcdef',
      token_fnrh_ativo: true,
      status: 'confirmada',
    })

    await hospedes_repo.create_many([
      {
        reserva_id: reserva.id,
        posicao: 1,
        ficha_status: 'pendente',
        nome_completo: 'Marcos Braz',
      },
    ])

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

  it('GET /reservas/publico/:token retorna 404 para token inexistente ou inativo', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/reservas/publico/token-inexistente',
    })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toHaveProperty('message')
  })

  it('PUT /reservas/publico/:token/hospedes/:posicao salva rascunho de ficha com sucesso', async () => {
    const reserva = await reservas_repo.create({
      hotel_id: HOTEL_ID,
      codigo: 'RES-000001',
      titular_nome: 'Marcos Braz',
      quarto_id: 'q1',
      regime_alimentacao_id: 'r1',
      check_in: '2026-12-01',
      check_out: '2026-12-10',
      quantidade_adultos: 1,
      quantidade_criancas: 0,
      valor_total: '500.00',
      detalhamento_diarias: [],
      token_fnrh: 'token-valido-1234567890abcdef',
      token_fnrh_ativo: true,
      status: 'confirmada',
    })

    await hospedes_repo.create_many([
      {
        reserva_id: reserva.id,
        posicao: 1,
        ficha_status: 'pendente',
      },
    ])

    const response = await app.inject({
      method: 'PUT',
      url: `/reservas/publico/${reserva.token_fnrh}/hospedes/1`,
      payload: {
        nome_completo: 'Marcos Braz Junior',
        nacionalidade: 'Brasileira',
      },
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.nome_completo).toBe('Marcos Braz Junior')
    expect(body.ficha_status).toBe('rascunho')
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
      await hospedes_repo.create_many([
        { reserva_id: reserva.id, posicao: 1, ficha_status: 'pendente' },
      ])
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
})
