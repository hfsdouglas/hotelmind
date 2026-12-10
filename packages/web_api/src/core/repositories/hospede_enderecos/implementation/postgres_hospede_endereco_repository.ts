import type { HospedeEndereco } from '@hotelmind/contracts'
import type { HospedeEndereco as HospedeEnderecoRow } from '@prisma/client'
import { HospedeNotFoundError } from '@/core/errors/hospede_errors'
import type { SavedCepAddress } from '@/core/repositories/hospede_enderecos/cep_lookup.repository'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type { DB } from '@/lib/prisma'

function map_row(row: HospedeEnderecoRow): HospedeEndereco {
  return {
    logradouro: row.logradouro,
    numero_endereco: row.numero,
    complemento: row.complemento,
    bairro: row.bairro,
    cidade: row.cidade,
    estado: row.estado,
    cep: row.cep,
    pais_residencia: row.pais,
    estrangeiro: row.estrangeiro,
    cmun: row.cmun,
  }
}

function to_data(address: HospedeEndereco) {
  return {
    logradouro: address.logradouro,
    numero: address.numero_endereco,
    complemento: address.complemento,
    bairro: address.bairro,
    cidade: address.cidade,
    estado: address.estado,
    cep: address.cep,
    pais: address.pais_residencia,
    estrangeiro: address.estrangeiro,
    cmun: address.cmun,
  }
}

export class PostgresHospedeEnderecoRepository
  implements IHospedeEnderecoRepository
{
  constructor(private readonly db: DB) {}

  async find_by_hospede_id(
    hotel_id: string,
    hospede_id: string
  ): Promise<HospedeEndereco | null> {
    const row = await this.db.hospedeEndereco.findFirst({
      where: { hospede_id: hospede_id, hospede: { hotel_id } },
    })
    return row ? map_row(row) : null
  }

  async list_by_hospede_ids(
    hotel_id: string,
    hospede_ids: string[]
  ): Promise<Map<string, HospedeEndereco>> {
    if (hospede_ids.length === 0) return new Map()
    const rows = await this.db.hospedeEndereco.findMany({
      where: { hospede_id: { in: hospede_ids }, hospede: { hotel_id } },
    })
    return new Map(rows.map(row => [row.hospede_id, map_row(row)]))
  }

  async create(
    hotel_id: string,
    hospede_id: string,
    address: HospedeEndereco
  ): Promise<HospedeEndereco> {
    const hospede = await this.db.hospede.findFirst({
      where: { id: hospede_id, hotel_id },
      select: { id: true },
    })
    if (!hospede) throw new HospedeNotFoundError()
    const row = await this.db.hospedeEndereco.create({
      data: { hospede_id: hospede.id, ...to_data(address) },
    })
    return map_row(row)
  }

  async update(
    hotel_id: string,
    hospede_id: string,
    address: HospedeEndereco
  ): Promise<HospedeEndereco | null> {
    const { count } = await this.db.hospedeEndereco.updateMany({
      where: { hospede_id: hospede_id, hospede: { hotel_id } },
      data: to_data(address),
    })
    if (count === 0) return null
    return this.find_by_hospede_id(hotel_id, hospede_id)
  }

  async delete(hotel_id: string, hospede_id: string): Promise<void> {
    await this.db.hospedeEndereco.deleteMany({
      where: { hospede_id: hospede_id, hospede: { hotel_id } },
    })
  }

  /** Cross-hotel on purpose: selects only the public address columns. */
  async find_latest_by_cep(cep: string): Promise<SavedCepAddress | null> {
    const row = await this.db.hospedeEndereco.findFirst({
      where: {
        cep,
        estrangeiro: false,
        cmun: { not: null },
        cidade: { not: null },
        estado: { not: null },
      },
      select: {
        logradouro: true,
        bairro: true,
        cidade: true,
        estado: true,
        cmun: true,
        updated_at: true,
      },
      orderBy: { updated_at: 'desc' },
    })
    if (!row?.cidade || !row.estado) return null
    return { cep, ...row, cidade: row.cidade, estado: row.estado }
  }
}
