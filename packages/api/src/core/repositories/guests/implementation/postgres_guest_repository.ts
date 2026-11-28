import type {
  Guest,
  GuestAddress,
  GuestAddressInput,
  GuestInput,
  TipoDocumento,
} from '@hotelmind/contracts'
import type { HospedeEndereco, Prisma } from '@prisma/client'
import { GuestDocumentConflictError } from '@/core/errors/guest_errors'
import type {
  GuestPaginationInput,
  IGuestRepository,
} from '@/core/repositories/guests/guest.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type { DB } from '@/lib/prisma'

type GuestRow = Prisma.HospedeGetPayload<{ include: { endereco: true } }>

function to_date_only(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null
}

function map_address(row: HospedeEndereco | null): GuestAddress | null {
  if (!row) return null
  return {
    logradouro: row.logradouro,
    numero_endereco: row.numero_endereco,
    complemento: row.complemento,
    bairro: row.bairro,
    cidade: row.cidade,
    estado: row.estado,
    cep: row.cep,
    pais_residencia: row.pais_residencia,
    estrangeiro: row.estrangeiro,
    cmun: row.cmun,
  }
}

function map_guest_row(row: GuestRow): Guest {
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
    endereco: map_address(row.endereco),
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  }
}

function to_scalar_data(data: GuestInput) {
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

function to_address_data(address: GuestAddressInput) {
  return {
    logradouro: address.logradouro ?? null,
    numero_endereco: address.numero_endereco ?? null,
    complemento: address.complemento ?? null,
    bairro: address.bairro ?? null,
    cidade: address.cidade ?? null,
    estado: address.estado ?? null,
    cep: address.cep ?? null,
    pais_residencia: address.pais_residencia ?? null,
    estrangeiro: address.estrangeiro ?? false,
    cmun: address.cmun ?? null,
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

export class PostgresGuestRepository implements IGuestRepository {
  constructor(private readonly db: DB) {}

  async list(
    hotel_id: string,
    pagination: GuestPaginationInput
  ): Promise<PaginatedResult<Guest>> {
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
      where.OR = [
        { nome_completo: contains },
        { numero_documento: contains },
        { email: contains },
        { telefone: contains },
      ]
    }

    const [rows, total] = await Promise.all([
      this.db.hospede.findMany({
        where,
        include: { endereco: true },
        orderBy: [{ [ordenar_por]: direcao }, { id: 'asc' }],
        skip: (pagina - 1) * limite,
        take: limite,
      }),
      this.db.hospede.count({ where }),
    ])

    return {
      data: rows.map(map_guest_row),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async find_by_id(hotel_id: string, id: string): Promise<Guest | null> {
    const row = await this.db.hospede.findFirst({
      where: { id, hotel_id },
      include: { endereco: true },
    })
    return row ? map_guest_row(row) : null
  }

  async find_by_document(
    hotel_id: string,
    tipo_documento: TipoDocumento,
    numero_documento: string
  ): Promise<Guest | null> {
    const row = await this.db.hospede.findFirst({
      where: { hotel_id, tipo_documento, numero_documento },
      include: { endereco: true },
    })
    return row ? map_guest_row(row) : null
  }

  async create(hotel_id: string, data: GuestInput): Promise<Guest> {
    try {
      const row = await this.db.hospede.create({
        data: {
          hotel_id,
          ...to_scalar_data(data),
          ...(data.endereco
            ? { endereco: { create: to_address_data(data.endereco) } }
            : {}),
        },
        include: { endereco: true },
      })
      return map_guest_row(row)
    } catch (err) {
      if (is_unique_violation(err)) throw new GuestDocumentConflictError()
      throw err
    }
  }

  async update(
    hotel_id: string,
    id: string,
    data: GuestInput
  ): Promise<Guest | null> {
    try {
      return await this.db.$transaction(async tx => {
        const { count } = await tx.hospede.updateMany({
          where: { id, hotel_id },
          data: to_scalar_data(data),
        })
        if (count === 0) return null

        if (data.endereco) {
          const address = to_address_data(data.endereco)
          await tx.hospedeEndereco.upsert({
            where: { hospede_id: id },
            create: { hospede_id: id, ...address },
            update: address,
          })
        } else {
          await tx.hospedeEndereco.deleteMany({
            where: { hospede_id: id, hospede: { hotel_id } },
          })
        }

        const row = await tx.hospede.findFirst({
          where: { id, hotel_id },
          include: { endereco: true },
        })
        return row ? map_guest_row(row) : null
      })
    } catch (err) {
      if (is_unique_violation(err)) throw new GuestDocumentConflictError()
      throw err
    }
  }

  async delete(hotel_id: string, id: string): Promise<void> {
    await this.db.hospede.deleteMany({ where: { id, hotel_id } })
  }

  async count_reservation_links(hotel_id: string, id: string): Promise<number> {
    return this.db.reservaHospede.count({
      where: { hospede_id: id, hospede: { hotel_id } },
    })
  }
}
