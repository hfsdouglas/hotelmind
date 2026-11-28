import type {
  DiariaReserva,
  FichaPreenchidaPor,
  FichaStatus,
  ReservaListParams,
  ReservaStatus,
} from '@hotelmind/contracts'
import type { Prisma } from '@prisma/client'
import { Reserva } from '@/core/entities/reserva'
import { ReservaHospede } from '@/core/entities/reserva_hospede'
import { OrcamentoNaoConversivelError } from '@/core/errors/orcamento_errors'
import {
  ReservaConflitoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import type { PaginatedResult } from '@/core/repositories/pagination'
import { computeObjectSha256 } from '@/core/utils/canonical_hash'
import { extract_hotel_prefix } from '@/core/utils/hotel_code'
import type { DB } from '@/lib/prisma'
import type {
  CreateReservaData,
  CreateReservaHospedeData,
  IReservaHospedeRepository,
  IReservaRepository,
  UpdateFichaHospedeData,
  UpdateReservaData,
} from '../reserva_repository'

function to_iso_date(d: Date | string | null | undefined): string | null {
  if (!d) return null
  if (d instanceof Date) return d.toISOString().slice(0, 10)
  return d.slice(0, 10)
}

// biome-ignore lint/suspicious/noExplicitAny: Prisma mapping
function map_hospede_row(row: any): ReservaHospede {
  return new ReservaHospede({
    id: row.id,
    reserva_id: row.reserva_id,
    posicao: row.posicao,
    ficha_status: row.ficha_status as FichaStatus,
    preenchido_por: row.preenchido_por as FichaPreenchidaPor | null,
    preenchido_em: row.preenchido_em,
    nome_completo: row.nome_completo,
    nacionalidade: row.nacionalidade,
    data_nascimento: row.data_nascimento,
    sexo: row.sexo,
    profissao: row.profissao,
    tipo_documento: row.tipo_documento,
    numero_documento: row.numero_documento,
    logradouro: row.endereco?.logradouro ?? row.logradouro ?? null,
    numero_endereco:
      row.endereco?.numero_endereco ?? row.numero_endereco ?? null,
    complemento: row.endereco?.complemento ?? row.complemento ?? null,
    bairro: row.endereco?.bairro ?? row.bairro ?? null,
    cidade: row.endereco?.cidade ?? row.cidade ?? null,
    estado: row.endereco?.estado ?? row.estado ?? null,
    cep: row.endereco?.cep ?? row.cep ?? null,
    endereco_estrangeiro: row.endereco?.estrangeiro ?? false,
    cmun: row.endereco?.cmun ?? null,
    pais_residencia:
      row.endereco?.pais_residencia ?? row.pais_residencia ?? null,
    telefone: row.telefone,
    email: row.email,
    motivo_viagem: row.motivo_viagem,
    meio_transporte: row.meio_transporte,
    responsavel_posicao: row.responsavel_posicao,
  })
}

// biome-ignore lint/suspicious/noExplicitAny: Prisma mapping
function map_reserva_row(row: any): Reserva {
  const parceiroObj = row.parceiro ?? row.parceiro_comercial ?? null
  const parceiroId = row.parceiro_id ?? row.parceiro_comercial_id ?? null

  return new Reserva({
    id: row.id,
    hotel_id: row.hotel_id,
    codigo: row.codigo,
    titular_nome: row.titular_nome,
    titular_telefone: row.titular_telefone,
    titular_email: row.titular_email,
    quarto_id: row.quarto_id,
    regime_alimentacao_id: row.regime_alimentacao_id,
    parceiro_id: parceiroId,
    parceiro_comercial_id: parceiroId,
    check_in: to_iso_date(row.check_in)!,
    check_out: to_iso_date(row.check_out)!,
    quantidade_adultos: row.quantidade_adultos,
    quantidade_criancas: row.quantidade_criancas,
    valor_total: row.valor_total.toString(),
    gross_total: row.valor_bruto_total?.toString() ?? null,
    discount_type: row.desconto_tipo ?? null,
    discount_value: row.desconto_valor ?? null,
    discount_total: row.valor_desconto_total?.toString() ?? null,
    coupon_code: row.cupom_desconto ?? null,
    discount_authorized_by_id: row.desconto_autorizado_por_id ?? null,
    detalhamento_diarias: row.detalhamento_diarias as DiariaReserva[],
    status: row.status as ReservaStatus,
    token_fnrh: row.token_fnrh,
    token_fnrh_ativo: row.token_fnrh_ativo,
    fnrh_enviada_em: row.fnrh_enviada_em,
    observacoes: row.observacoes,
    orcamento_id: row.orcamento_id ?? null,
    quarto: row.quarto
      ? {
          id: row.quarto.id,
          identificacao: row.quarto.identificacao,
          categoria_nome: row.quarto.categoria?.nome ?? '',
        }
      : undefined,
    regime_alimentacao: row.regime_alimentacao
      ? {
          id: row.regime_alimentacao.id,
          titulo: row.regime_alimentacao.titulo,
          cor_pulseira: row.regime_alimentacao.cor_pulseira,
        }
      : undefined,
    parceiro: parceiroObj
      ? {
          id: parceiroObj.id,
          razao_social: parceiroObj.razao_social,
        }
      : null,
    parceiro_comercial: parceiroObj
      ? {
          id: parceiroObj.id,
          razao_social: parceiroObj.razao_social,
        }
      : null,
    hospedes: row.hospedes ? row.hospedes.map(map_hospede_row) : undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })
}

const RESERVA_DEFAULT_INCLUDE = {
  quarto: {
    include: {
      categoria: true,
    },
  },
  regime_alimentacao: true,
  parceiro: true,
  hospedes: {
    include: {
      endereco: true,
    },
    orderBy: {
      posicao: 'asc' as const,
    },
  },
  logs: {
    orderBy: {
      created_at: 'desc' as const,
    },
  },
}

export class PostgresReservaRepository implements IReservaRepository {
  constructor(private readonly prisma: DB) {}

  private handle_exclusion_error(error: unknown): never {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.includes('reservas_sem_conflito_quarto') || msg.includes('23P01')) {
      throw new ReservaConflitoError()
    }
    if (this.is_orcamento_unique_violation(error)) {
      throw new OrcamentoNaoConversivelError()
    }
    throw error
  }

  private is_orcamento_unique_violation(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false
    const { code, meta } = error as {
      code?: string
      meta?: { target?: string | string[] }
    }
    if (code !== 'P2002') return false
    const target = meta?.target
    return Array.isArray(target)
      ? target.includes('orcamento_id')
      : String(target ?? '').includes('orcamento_id')
  }

  async create(data: CreateReservaData): Promise<Reserva> {
    try {
      const created = await this.prisma.reserva.create({
        data: {
          hotel_id: data.hotel_id,
          codigo: data.codigo,
          titular_nome: data.titular_nome,
          titular_telefone: data.titular_telefone,
          titular_email: data.titular_email,
          quarto_id: data.quarto_id,
          regime_alimentacao_id: data.regime_alimentacao_id,
          parceiro_id: data.parceiro_id ?? data.parceiro_comercial_id,
          check_in: new Date(`${data.check_in}T00:00:00.000Z`),
          check_out: new Date(`${data.check_out}T00:00:00.000Z`),
          quantidade_adultos: data.quantidade_adultos,
          quantidade_criancas: data.quantidade_criancas ?? 0,
          valor_total: data.valor_total,
          valor_bruto_total: data.gross_total ?? data.valor_total,
          desconto_tipo: data.discount_type ?? null,
          desconto_valor: data.discount_value ?? null,
          valor_desconto_total: data.discount_total ?? '0.00',
          cupom_desconto: data.coupon_code ?? null,
          desconto_autorizado_por_id: data.discount_authorized_by_id ?? null,
          detalhamento_diarias:
            data.detalhamento_diarias as unknown as Prisma.InputJsonValue,
          status: data.status ?? 'a_confirmar',
          token_fnrh: data.token_fnrh,
          token_fnrh_ativo: data.token_fnrh_ativo ?? true,
          observacoes: data.observacoes,
          orcamento_id: data.orcamento_id ?? null,
        },
        include: RESERVA_DEFAULT_INCLUDE,
      })

      return map_reserva_row(created)
    } catch (error) {
      this.handle_exclusion_error(error)
    }
  }

  async update(
    id: string,
    hotel_id: string,
    data: UpdateReservaData
  ): Promise<Reserva | null> {
    try {
      const existing = await this.prisma.reserva.findFirst({
        where: { id, hotel_id },
      })
      if (!existing) return null

      const updated = await this.prisma.reserva.update({
        where: { id },
        data: {
          titular_nome: data.titular_nome,
          titular_telefone: data.titular_telefone,
          titular_email: data.titular_email,
          quarto_id: data.quarto_id,
          regime_alimentacao_id: data.regime_alimentacao_id,
          parceiro_id:
            data.parceiro_id !== undefined
              ? data.parceiro_id
              : data.parceiro_comercial_id,
          check_in: data.check_in
            ? new Date(`${data.check_in}T00:00:00.000Z`)
            : undefined,
          check_out: data.check_out
            ? new Date(`${data.check_out}T00:00:00.000Z`)
            : undefined,
          quantidade_adultos: data.quantidade_adultos,
          quantidade_criancas: data.quantidade_criancas,
          valor_total: data.valor_total,
          valor_bruto_total: data.gross_total,
          desconto_tipo: data.discount_type,
          desconto_valor: data.discount_value,
          valor_desconto_total: data.discount_total,
          cupom_desconto: data.coupon_code,
          desconto_autorizado_por_id: data.discount_authorized_by_id,
          detalhamento_diarias: data.detalhamento_diarias
            ? (data.detalhamento_diarias as unknown as Prisma.InputJsonValue)
            : undefined,
          status: data.status,
          token_fnrh: data.token_fnrh,
          token_fnrh_ativo: data.token_fnrh_ativo,
          fnrh_enviada_em: data.fnrh_enviada_em
            ? new Date(data.fnrh_enviada_em)
            : undefined,
          observacoes: data.observacoes,
        },
        include: RESERVA_DEFAULT_INCLUDE,
      })

      return map_reserva_row(updated)
    } catch (error) {
      this.handle_exclusion_error(error)
    }
  }

  async find_by_id(id: string, hotel_id: string): Promise<Reserva | null> {
    const row = await this.prisma.reserva.findFirst({
      where: {
        hotel_id,
        OR: [{ id }, { codigo: id }],
      },
      include: RESERVA_DEFAULT_INCLUDE,
    })
    return row ? map_reserva_row(row) : null
  }

  async find_by_token_fnrh(token: string): Promise<Reserva | null> {
    const row = await this.prisma.reserva.findUnique({
      where: { token_fnrh: token },
      include: RESERVA_DEFAULT_INCLUDE,
    })
    return row ? map_reserva_row(row) : null
  }

  async find_conflito(
    quarto_id: string,
    check_in: string,
    check_out: string,
    ignorar_reserva_id?: string
  ): Promise<boolean> {
    const count = await this.prisma.reserva.count({
      where: {
        quarto_id,
        status: { in: ['a_confirmar', 'confirmada', 'check_in', 'check_out'] },
        id: ignorar_reserva_id ? { not: ignorar_reserva_id } : undefined,
        check_in: { lt: new Date(`${check_out}T00:00:00.000Z`) },
        check_out: { gt: new Date(`${check_in}T00:00:00.000Z`) },
      },
    })
    return count > 0
  }

  async find_conflitos_por_quartos(
    quartos_ids: string[],
    check_in: string,
    check_out: string,
    ignorar_reserva_id?: string
  ): Promise<string[]> {
    if (quartos_ids.length === 0) return []

    const ocupadas = await this.prisma.reserva.findMany({
      where: {
        quarto_id: { in: quartos_ids },
        status: { in: ['a_confirmar', 'confirmada', 'check_in', 'check_out'] },
        id: ignorar_reserva_id ? { not: ignorar_reserva_id } : undefined,
        check_in: { lt: new Date(`${check_out}T00:00:00.000Z`) },
        check_out: { gt: new Date(`${check_in}T00:00:00.000Z`) },
      },
      select: { quarto_id: true },
    })

    return Array.from(new Set(ocupadas.map(o => o.quarto_id)))
  }

  async list(
    hotel_id: string,
    params: ReservaListParams
  ): Promise<PaginatedResult<Reserva>> {
    const pagina = params.pagina && params.pagina > 0 ? params.pagina : 1
    const limite = params.limite && params.limite > 0 ? params.limite : 10
    const skip = (pagina - 1) * limite

    const where: Prisma.ReservaWhereInput = {
      hotel_id,
    }

    if (params.status) {
      where.status = params.status
    }
    if (params.quarto_id) {
      where.quarto_id = params.quarto_id
    }
    if (params.regime_alimentacao_id) {
      where.regime_alimentacao_id = params.regime_alimentacao_id
    }
    const parceiroIdFilter = params.parceiro_id ?? params.parceiro_comercial_id
    if (parceiroIdFilter) {
      where.parceiro_id = parceiroIdFilter
    }
    if (params.check_in_de) {
      where.check_in = {
        ...(where.check_in as Prisma.DateTimeFilter),
        gte: new Date(`${params.check_in_de}T00:00:00.000Z`),
      }
    }
    if (params.check_in_ate) {
      where.check_in = {
        ...(where.check_in as Prisma.DateTimeFilter),
        lte: new Date(`${params.check_in_ate}T00:00:00.000Z`),
      }
    }

    if (params.busca) {
      const q = params.busca.trim()
      where.OR = [
        { codigo: { contains: q, mode: 'insensitive' } },
        { titular_nome: { contains: q, mode: 'insensitive' } },
        {
          hospedes: {
            some: {
              nome_completo: { contains: q, mode: 'insensitive' },
            },
          },
        },
      ]
    }

    const [total, rows] = await Promise.all([
      this.prisma.reserva.count({ where }),
      this.prisma.reserva.findMany({
        where,
        include: RESERVA_DEFAULT_INCLUDE,
        orderBy: { created_at: 'desc' },
        skip,
        take: limite,
      }),
    ])

    return {
      data: rows.map(map_reserva_row),
      meta: {
        total,
        pagina,
        limite,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async gerar_proximo_codigo(hotel_id: string): Promise<string> {
    const hotel = await this.prisma.hotel.findUnique({
      where: { id: hotel_id },
      select: { nome_fantasia: true, nome_hotel: true },
    })
    const name =
      hotel?.nome_fantasia || hotel?.nome_hotel || 'Furnaspark Resort'
    const prefix = extract_hotel_prefix(name)
    const total = await this.prisma.reserva.count({
      where: { hotel_id },
    })
    return `${prefix}-${String(total + 1).padStart(6, '0')}`
  }

  async create_log(
    reserva_id: string,
    hotel_id: string,
    dados_reserva: Record<string, unknown>,
    user_id?: string | null
  ): Promise<void> {
    const hash = computeObjectSha256(dados_reserva)

    // Verifica se o último log possui o mesmo hash para economizar armazenamento
    const ultimoLog = await this.prisma.reservaLog.findFirst({
      where: { reserva_id },
      orderBy: { created_at: 'desc' },
      select: { dados_hash: true },
    })

    if (ultimoLog && ultimoLog.dados_hash === hash) {
      return
    }

    await this.prisma.reservaLog.create({
      data: {
        reserva_id,
        hotel_id,
        user_id: user_id ?? null,
        dados_hash: hash,
        dados_reserva: dados_reserva as Prisma.InputJsonValue,
      },
    })
  }

  async create_status_historico(
    reserva_id: string,
    status_anterior: string | null,
    status_novo: string,
    user_id?: string | null
  ): Promise<void> {
    const reserva = await this.prisma.reserva.findUnique({
      where: { id: reserva_id },
      select: { hotel_id: true },
    })
    if (reserva) {
      await this.create_log(
        reserva_id,
        reserva.hotel_id,
        { status_anterior, status: status_novo },
        user_id
      )
    }
  }
}

export class PostgresReservaHospedeRepository
  implements IReservaHospedeRepository
{
  constructor(private readonly prisma: DB) {}

  async create_many(hospedes: CreateReservaHospedeData[]): Promise<void> {
    if (hospedes.length === 0) return

    await this.prisma.reservaHospede.createMany({
      data: hospedes.map(h => ({
        reserva_id: h.reserva_id,
        posicao: h.posicao,
        ficha_status: h.ficha_status ?? 'pendente',
        nome_completo: h.nome_completo,
        telefone: h.telefone ?? null,
        email: h.email ?? null,
      })),
    })
  }

  async find_by_reserva_id(reserva_id: string): Promise<ReservaHospede[]> {
    const rows = await this.prisma.reservaHospede.findMany({
      where: { reserva_id },
      include: { endereco: true },
      orderBy: { posicao: 'asc' },
    })
    return rows.map(map_hospede_row)
  }

  async find_by_reserva_and_posicao(
    reserva_id: string,
    posicao: number
  ): Promise<ReservaHospede | null> {
    const row = await this.prisma.reservaHospede.findUnique({
      where: {
        reserva_id_posicao: {
          reserva_id,
          posicao,
        },
      },
      include: { endereco: true },
    })
    return row ? map_hospede_row(row) : null
  }

  async update_ficha(
    reserva_id: string,
    posicao: number,
    data: UpdateFichaHospedeData
  ): Promise<ReservaHospede | null> {
    const existing = await this.find_by_reserva_and_posicao(reserva_id, posicao)
    if (!existing) return null

    const hasEnderecoUpdates =
      data.logradouro !== undefined ||
      data.numero_endereco !== undefined ||
      data.complemento !== undefined ||
      data.bairro !== undefined ||
      data.cidade !== undefined ||
      data.estado !== undefined ||
      data.cep !== undefined ||
      data.endereco_estrangeiro !== undefined ||
      data.cmun !== undefined ||
      data.pais_residencia !== undefined

    const updated = await this.prisma.reservaHospede.update({
      where: {
        reserva_id_posicao: {
          reserva_id,
          posicao,
        },
      },
      data: {
        ficha_status: data.ficha_status,
        preenchido_por: data.preenchido_por,
        preenchido_em: data.preenchido_em
          ? new Date(data.preenchido_em)
          : undefined,
        nome_completo: data.nome_completo,
        nacionalidade: data.nacionalidade,
        data_nascimento: data.data_nascimento
          ? new Date(`${data.data_nascimento}T00:00:00.000Z`)
          : undefined,
        sexo: data.sexo,
        profissao: data.profissao,
        tipo_documento: data.tipo_documento,
        numero_documento: data.numero_documento,
        telefone: data.telefone,
        email: data.email,
        motivo_viagem: data.motivo_viagem,
        meio_transporte: data.meio_transporte,
        responsavel_posicao: data.responsavel_posicao,
        endereco: hasEnderecoUpdates
          ? {
              upsert: {
                create: {
                  logradouro: data.logradouro,
                  numero_endereco: data.numero_endereco,
                  complemento: data.complemento,
                  bairro: data.bairro,
                  cidade: data.cidade,
                  estado: data.estado,
                  cep: data.cep,
                  estrangeiro: data.endereco_estrangeiro ?? false,
                  cmun: data.cmun ?? null,
                  pais_residencia: data.pais_residencia,
                },
                update: {
                  ...(data.logradouro !== undefined
                    ? { logradouro: data.logradouro }
                    : {}),
                  ...(data.numero_endereco !== undefined
                    ? { numero_endereco: data.numero_endereco }
                    : {}),
                  ...(data.complemento !== undefined
                    ? { complemento: data.complemento }
                    : {}),
                  ...(data.bairro !== undefined ? { bairro: data.bairro } : {}),
                  ...(data.cidade !== undefined ? { cidade: data.cidade } : {}),
                  ...(data.estado !== undefined ? { estado: data.estado } : {}),
                  ...(data.cep !== undefined ? { cep: data.cep } : {}),
                  ...(data.endereco_estrangeiro !== undefined
                    ? { estrangeiro: data.endereco_estrangeiro }
                    : {}),
                  ...(data.cmun !== undefined ? { cmun: data.cmun } : {}),
                  ...(data.pais_residencia !== undefined
                    ? { pais_residencia: data.pais_residencia }
                    : {}),
                },
              },
            }
          : undefined,
      },
      include: { endereco: true },
    })

    return map_hospede_row(updated)
  }

  async adjust_positions(
    reserva_id: string,
    nova_quantidade: number
  ): Promise<void> {
    const atuais = await this.find_by_reserva_id(reserva_id)
    const atual_count = atuais.length

    if (nova_quantidade === atual_count) return

    if (nova_quantidade > atual_count) {
      const novos: CreateReservaHospedeData[] = []
      for (let p = atual_count + 1; p <= nova_quantidade; p++) {
        novos.push({
          reserva_id,
          posicao: p,
          ficha_status: 'pendente',
        })
      }
      await this.create_many(novos)
    } else {
      const a_remover = atuais.slice(nova_quantidade)
      const preenchidas = a_remover.filter(h => h.ficha_status === 'preenchida')
      if (preenchidas.length > 0) {
        throw new ReservaValidationError(
          `Não é possível reduzir a quantidade de pessoas pois as posições (${preenchidas.map(h => h.posicao).join(', ')}) contêm fichas já preenchidas.`
        )
      }

      await this.prisma.reservaHospede.deleteMany({
        where: {
          reserva_id,
          posicao: { gt: nova_quantidade },
        },
      })
    }
  }
}
