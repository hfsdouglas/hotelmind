import type { OrcamentoStatus } from '@hotelmind/contracts'
import type { Prisma } from '@prisma/client'
import { Orcamento } from '@/core/entities/orcamento'
import { OrcamentoNotFoundError } from '@/core/errors/orcamento_errors'
import {
  type DiariaRecord,
  from_diaria_record,
  to_diaria_record,
} from '@/core/repositories/diaria_record'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type { DB } from '@/lib/prisma'
import type {
  CreateOrcamentoData,
  IOrcamentoRepository,
  OrcamentoListFilter,
  UpdateOrcamentoData,
} from '../orcamento_repository'

const DEFAULT_INCLUDE = {
  lead: true,
  hospede: { select: { id: true, nome_completo: true } },
  regime_alimentacao: true,
  categoria_quarto: true,
  parceiro: true,
  reserva: { select: { id: true, codigo: true } },
}

// biome-ignore lint/suspicious/noExplicitAny: Prisma relations mapping
function map_row(row: any): Orcamento {
  return new Orcamento({
    id: row.id,
    hotel_id: row.hotel_id,
    lead_id: row.lead_id,
    hospede_id: row.hospede_id ?? null,
    hospede: row.hospede
      ? { id: row.hospede.id, nome_completo: row.hospede.nome_completo }
      : null,
    parceiro_id: row.parceiro_id ?? null,
    regime_alimentacao_id: row.regime_alimentacao_id,
    categoria_quarto_id: row.categoria_quarto_id,
    check_in: row.check_in,
    check_out: row.check_out,
    quantidade_adultos: row.quantidade_adultos,
    quantidade_criancas: row.quantidade_criancas,
    quantidade_pets: row.quantidade_pets,
    valor_total: row.valor_total,
    valor_bruto_total: row.valor_bruto_total ?? null,
    desconto_tipo: row.desconto_tipo ?? null,
    desconto_valor: row.desconto_valor ?? null,
    valor_desconto_total: row.valor_desconto_total ?? null,
    desconto_autorizado_por_id: row.desconto_autorizado_por_id ?? null,
    detalhamento_noites: (row.detalhamento_noites as DiariaRecord[]).map(
      from_diaria_record
    ),
    token_publico: row.token_publico,
    status: row.status as OrcamentoStatus,
    observacoes: row.observacoes,
    cupom_desconto: row.cupom_desconto,
    reserva: row.reserva
      ? { id: row.reserva.id, codigo: row.reserva.codigo }
      : null,
    lead: row.lead
      ? {
          id: row.lead.id,
          nome: row.lead.nome,
          telefone: row.lead.telefone,
          email: row.lead.email,
        }
      : undefined,
    parceiro: row.parceiro
      ? {
          id: row.parceiro.id,
          razao_social: row.parceiro.razao_social,
          nome_fantasia: row.parceiro.nome_fantasia,
        }
      : undefined,
    hotel: row.hotel
      ? {
          id: row.hotel.id,
          nome_fantasia: row.hotel.nome_fantasia,
          nome_hotel: row.hotel.nome_hotel,
          telefone_comercial: row.hotel.telefone_comercial,
          celular: row.hotel.celular,
          email_comercial: row.hotel.email_comercial,
          endereco: row.hotel.enderecos?.[0]
            ? {
                rua: row.hotel.enderecos[0].logradouro,
                numero: row.hotel.enderecos[0].numero,
                bairro: row.hotel.enderecos[0].bairro,
                complemento: row.hotel.enderecos[0].complemento,
                cep: row.hotel.enderecos[0].cep,
                cidade: row.hotel.enderecos[0].cidade,
                estado: row.hotel.enderecos[0].estado,
              }
            : null,
          tema: row.hotel.tema
            ? {
                logo_principal: row.hotel.tema.logo_principal,
                cor_primaria: row.hotel.tema.cor_primaria,
                cor_secundaria: row.hotel.tema.cor_secundaria,
                cor_fundo: row.hotel.tema.cor_fundo,
                cor_superficie: row.hotel.tema.cor_superficie,
                cor_texto_principal: row.hotel.tema.cor_texto_principal,
                cor_texto_secundario: row.hotel.tema.cor_texto_secundario,
                cor_destaque: row.hotel.tema.cor_destaque,
              }
            : row.hotel.tema === null
              ? null
              : undefined,
        }
      : undefined,
    regime_alimentacao: row.regime_alimentacao
      ? {
          id: row.regime_alimentacao.id,
          titulo: row.regime_alimentacao.titulo,
          cor_pulseira: row.regime_alimentacao.cor_pulseira,
        }
      : undefined,
    categoria_quarto: row.categoria_quarto
      ? {
          id: row.categoria_quarto.id,
          nome: row.categoria_quarto.nome,
        }
      : undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  })
}

export class PostgresOrcamentoRepository implements IOrcamentoRepository {
  constructor(private readonly db: DB) {}

  async create(data: CreateOrcamentoData): Promise<Orcamento> {
    const row = await this.db.orcamento.create({
      data: {
        hotel_id: data.hotel_id,
        lead_id: data.lead_id,
        hospede_id: data.hospede_id ?? null,
        parceiro_id: data.parceiro_id ?? null,
        regime_alimentacao_id: data.regime_alimentacao_id,
        categoria_quarto_id: data.categoria_quarto_id,
        check_in: data.check_in,
        check_out: data.check_out,
        quantidade_adultos: data.quantidade_adultos,
        quantidade_criancas: data.quantidade_criancas ?? 0,
        quantidade_pets: data.quantidade_pets ?? 0,
        valor_total: data.valor_total,
        valor_bruto_total: data.valor_bruto_total ?? data.valor_total,
        desconto_tipo: data.desconto_tipo ?? null,
        desconto_valor: data.desconto_valor ?? null,
        valor_desconto_total: data.valor_desconto_total ?? '0.00',
        desconto_autorizado_por_id: data.desconto_autorizado_por_id ?? null,
        detalhamento_noites: data.detalhamento_noites.map(
          to_diaria_record
        ) as unknown as Prisma.InputJsonValue,
        token_publico: data.token_publico,
        status: data.status ?? 'pendente',
        observacoes: data.observacoes,
        cupom_desconto: data.cupom_desconto,
      },
      include: DEFAULT_INCLUDE,
    })

    return map_row(row)
  }

  async update(data: UpdateOrcamentoData): Promise<Orcamento> {
    const updateData: Prisma.OrcamentoUncheckedUpdateInput = {
      ...(data.hospede_id !== undefined ? { hospede_id: data.hospede_id } : {}),
      ...(data.parceiro_id !== undefined
        ? { parceiro_id: data.parceiro_id }
        : {}),
      ...(data.regime_alimentacao_id !== undefined
        ? { regime_alimentacao_id: data.regime_alimentacao_id }
        : {}),
      ...(data.categoria_quarto_id !== undefined
        ? { categoria_quarto_id: data.categoria_quarto_id }
        : {}),
      ...(data.check_in !== undefined ? { check_in: data.check_in } : {}),
      ...(data.check_out !== undefined ? { check_out: data.check_out } : {}),
      ...(data.quantidade_adultos !== undefined
        ? { quantidade_adultos: data.quantidade_adultos }
        : {}),
      ...(data.quantidade_criancas !== undefined
        ? { quantidade_criancas: data.quantidade_criancas }
        : {}),
      ...(data.quantidade_pets !== undefined
        ? { quantidade_pets: data.quantidade_pets }
        : {}),
      ...(data.valor_total !== undefined
        ? { valor_total: data.valor_total }
        : {}),
      ...(data.valor_bruto_total !== undefined
        ? { valor_bruto_total: data.valor_bruto_total }
        : {}),
      ...(data.desconto_tipo !== undefined
        ? { desconto_tipo: data.desconto_tipo }
        : {}),
      ...(data.desconto_valor !== undefined
        ? { desconto_valor: data.desconto_valor }
        : {}),
      ...(data.valor_desconto_total !== undefined
        ? { valor_desconto_total: data.valor_desconto_total }
        : {}),
      ...(data.desconto_autorizado_por_id !== undefined
        ? { desconto_autorizado_por_id: data.desconto_autorizado_por_id }
        : {}),
      ...(data.detalhamento_noites !== undefined
        ? {
            detalhamento_noites: data.detalhamento_noites.map(
              to_diaria_record
            ) as unknown as Prisma.InputJsonValue,
          }
        : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.observacoes !== undefined
        ? { observacoes: data.observacoes }
        : {}),
      ...(data.cupom_desconto !== undefined
        ? { cupom_desconto: data.cupom_desconto }
        : {}),
    }

    const row = await this.db.orcamento.update({
      where: {
        id: data.id,
      },
      data: updateData,
      include: DEFAULT_INCLUDE,
    })

    return map_row(row)
  }

  async delete(id: string, hotel_id: string): Promise<void> {
    await this.db.orcamento.deleteMany({
      where: {
        id,
        hotel_id,
      },
    })
  }

  async marcar_como_convertido(
    id: string,
    hotel_id: string
  ): Promise<Orcamento> {
    await this.db.orcamento.updateMany({
      where: { id, hotel_id },
      data: { status: 'aprovado' },
    })
    const row = await this.db.orcamento.findFirst({
      where: { id, hotel_id },
      include: DEFAULT_INCLUDE,
    })
    if (!row) throw new OrcamentoNotFoundError()
    return map_row(row)
  }

  async find_by_id(id: string, hotel_id: string): Promise<Orcamento | null> {
    const row = await this.db.orcamento.findFirst({
      where: {
        id,
        hotel_id,
      },
      include: DEFAULT_INCLUDE,
    })

    if (!row) return null
    return map_row(row)
  }

  async find_by_token_publico(token: string): Promise<Orcamento | null> {
    const row = await this.db.orcamento.findUnique({
      where: {
        token_publico: token,
      },
      include: {
        lead: true,
        regime_alimentacao: true,
        categoria_quarto: true,
        reserva: { select: { id: true, codigo: true } },
        hotel: {
          include: {
            enderecos: { take: 1, orderBy: { created_at: 'asc' } },
            tema: {
              select: {
                logo_principal: true,
                cor_primaria: true,
                cor_secundaria: true,
                cor_fundo: true,
                cor_superficie: true,
                cor_texto_principal: true,
                cor_texto_secundario: true,
                cor_destaque: true,
              },
            },
          },
        },
      },
    })

    if (!row) return null
    return map_row(row)
  }

  async list(
    hotel_id: string,
    filter: OrcamentoListFilter
  ): Promise<PaginatedResult<Orcamento>> {
    const {
      pagina,
      limite,
      busca,
      parceiro_id,
      regime_alimentacao_id,
      categoria_quarto_id,
      status,
      check_in_de,
      check_in_ate,
    } = filter

    let parceiro_filter: { parceiro_id?: string | null } = {}
    if (parceiro_id !== undefined) {
      if (parceiro_id === null || parceiro_id === 'publico') {
        parceiro_filter = { parceiro_id: null }
      } else {
        parceiro_filter = { parceiro_id }
      }
    }

    const where = {
      hotel_id,
      ...parceiro_filter,
      ...(regime_alimentacao_id ? { regime_alimentacao_id } : {}),
      ...(categoria_quarto_id ? { categoria_quarto_id } : {}),
      ...(status ? { status } : {}),
      ...(check_in_de || check_in_ate
        ? {
            check_in: {
              ...(check_in_de ? { gte: check_in_de } : {}),
              ...(check_in_ate ? { lte: check_in_ate } : {}),
            },
          }
        : {}),
      ...(busca
        ? {
            OR: [
              {
                lead: {
                  nome: { contains: busca, mode: 'insensitive' as const },
                },
              },
              {
                lead: {
                  email: { contains: busca, mode: 'insensitive' as const },
                },
              },
              { lead: { telefone: { contains: busca } } },
              {
                observacoes: { contains: busca, mode: 'insensitive' as const },
              },
            ],
          }
        : {}),
    }

    const [rows, total] = await Promise.all([
      this.db.orcamento.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: (pagina - 1) * limite,
        take: limite,
        include: DEFAULT_INCLUDE,
      }),
      this.db.orcamento.count({ where }),
    ])

    const total_paginas = Math.max(1, Math.ceil(total / limite))

    return {
      data: rows.map(map_row),
      meta: {
        total,
        pagina,
        limite,
        ultima_pagina: total_paginas,
      },
    }
  }
}
