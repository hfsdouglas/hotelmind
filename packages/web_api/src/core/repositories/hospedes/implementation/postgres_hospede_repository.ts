import type { TipoDocumento } from '@hotelmind/contracts'
import type { Hospede as HospedeRow, Prisma } from '@prisma/client'
import { HospedeDocumentConflictError } from '@/core/errors/hospede_errors'
import type {
  ContatoHospedeQuery,
  HospedePaginationInput,
  HospedeRecord,
  HospedeRecordInput,
  IHospedeRepository,
} from '@/core/repositories/hospedes/hospede.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type { DB } from '@/lib/prisma'

function to_date_only(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null
}

function map_hospede_row(row: HospedeRow): HospedeRecord {
  return {
    id: row.id,
    nome_completo: row.nome_completo,
    tipo_documento: row.tipo_documento as TipoDocumento | null,
    numero_documento: row.numero_documento,
    data_nascimento: to_date_only(row.data_nascimento),
    nacionalidade: row.nacionalidade,
    sexo: row.sexo,
    profissao: row.profissao,
    telefone: row.telefone,
    email: row.email,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  }
}

function to_scalar_data(data: HospedeRecordInput) {
  return {
    nome_completo: data.nome_completo,
    tipo_documento: data.tipo_documento ?? null,
    numero_documento: data.numero_documento ?? null,
    data_nascimento: data.data_nascimento
      ? new Date(`${data.data_nascimento}T00:00:00.000Z`)
      : null,
    nacionalidade: data.nacionalidade ?? null,
    sexo: data.sexo ?? null,
    profissao: data.profissao ?? null,
    telefone: data.telefone ?? null,
    email: data.email ?? null,
  }
}

function is_unique_violation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === 'P2002'
  )
}

export class PostgresHospedeRepository implements IHospedeRepository {
  constructor(private readonly db: DB) {}

  async list(
    hotel_id: string,
    pagination: HospedePaginationInput
  ): Promise<PaginatedResult<HospedeRecord>> {
    const {
      pagina,
      limite,
      busca,
      ordenar_por = 'nome_completo',
      direcao = 'asc',
    } = pagination

    const where: Prisma.HospedeWhereInput = { hotel_id }
    if (busca) {
      const contains = { contains: busca, mode: 'insensitive' as const }
      const or: Prisma.HospedeWhereInput[] = [
        { nome_completo: contains },
        { numero_documento: contains },
        { email: contains },
        { telefone: contains },
      ]
      // Formatted terms (CPF/phone masks) also match the digits-only columns.
      const digits = busca.replace(/\D/g, '')
      if (digits.length > 0 && digits !== busca) {
        or.push(
          { numero_documento: { contains: digits } },
          { telefone: { contains: digits } }
        )
      }
      where.OR = or
    }

    const [rows, total] = await Promise.all([
      this.db.hospede.findMany({
        where,
        orderBy: [{ [ordenar_por]: direcao }, { id: 'asc' }],
        skip: (pagina - 1) * limite,
        take: limite,
      }),
      this.db.hospede.count({ where }),
    ])

    return {
      data: rows.map(map_hospede_row),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async find_by_id(
    hotel_id: string,
    id: string
  ): Promise<HospedeRecord | null> {
    const row = await this.db.hospede.findFirst({
      where: { id, hotel_id },
    })
    return row ? map_hospede_row(row) : null
  }

  async find_by_document(
    hotel_id: string,
    tipo_documento: TipoDocumento,
    numero_documento: string
  ): Promise<HospedeRecord | null> {
    const row = await this.db.hospede.findFirst({
      where: { hotel_id, tipo_documento, numero_documento },
    })
    return row ? map_hospede_row(row) : null
  }

  async create(
    hotel_id: string,
    data: HospedeRecordInput
  ): Promise<HospedeRecord> {
    try {
      const row = await this.db.hospede.create({
        data: {
          hotel_id,
          ...to_scalar_data(data),
        },
      })
      return map_hospede_row(row)
    } catch (err) {
      if (is_unique_violation(err)) throw new HospedeDocumentConflictError()
      throw err
    }
  }

  async update(
    hotel_id: string,
    id: string,
    data: HospedeRecordInput
  ): Promise<HospedeRecord | null> {
    try {
      return await this.db.$transaction(async tx => {
        const { count } = await tx.hospede.updateMany({
          where: { id, hotel_id },
          data: to_scalar_data(data),
        })
        if (count === 0) return null

        const row = await tx.hospede.findFirst({
          where: { id, hotel_id },
        })
        return row ? map_hospede_row(row) : null
      })
    } catch (err) {
      if (is_unique_violation(err)) throw new HospedeDocumentConflictError()
      throw err
    }
  }

  async delete(hotel_id: string, id: string): Promise<void> {
    await this.db.hospede.deleteMany({ where: { id, hotel_id } })
  }

  async count_reservation_links(hotel_id: string, id: string): Promise<number> {
    const [posicoes, titulares] = await Promise.all([
      this.db.reservaHospede.count({
        where: { hospede_id: id, hospede: { hotel_id } },
      }),
      this.db.reserva.count({ where: { hotel_id, titular_id: id } }),
    ])
    return posicoes + titulares
  }

  async find_by_contact(
    hotel_id: string,
    contact: ContatoHospedeQuery,
    limit = 2
  ): Promise<HospedeRecord[]> {
    const where: Prisma.HospedeWhereInput = { hotel_id }
    if (contact.telefone !== undefined) {
      where.telefone = contact.telefone
    } else if (contact.email !== undefined) {
      where.email = { equals: contact.email, mode: 'insensitive' }
    } else {
      return []
    }

    const rows = await this.db.hospede.findMany({
      where,
      orderBy: [{ updated_at: 'desc' }, { id: 'asc' }],
      take: limit,
    })
    return rows.map(map_hospede_row)
  }

  async count_quote_links(hotel_id: string, id: string): Promise<number> {
    return this.db.orcamento.count({
      where: { hospede_id: id, hotel_id },
    })
  }
}
