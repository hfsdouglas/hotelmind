import type { GuestAddress } from '@hotelmind/contracts'
import type { HospedeEndereco } from '@prisma/client'
import { GuestNotFoundError } from '@/core/errors/guest_errors'
import type { SavedCepAddress } from '@/core/repositories/guest_addresses/cep_lookup.repository'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'
import type { DB } from '@/lib/prisma'

function map_row(row: HospedeEndereco): GuestAddress {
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

function to_data(address: GuestAddress) {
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

export class PostgresGuestAddressRepository implements IGuestAddressRepository {
  constructor(private readonly db: DB) {}

  async find_by_guest_id(
    hotel_id: string,
    guest_id: string
  ): Promise<GuestAddress | null> {
    const row = await this.db.hospedeEndereco.findFirst({
      where: { hospede_id: guest_id, hospede: { hotel_id } },
    })
    return row ? map_row(row) : null
  }

  async list_by_guest_ids(
    hotel_id: string,
    guest_ids: string[]
  ): Promise<Map<string, GuestAddress>> {
    if (guest_ids.length === 0) return new Map()
    const rows = await this.db.hospedeEndereco.findMany({
      where: { hospede_id: { in: guest_ids }, hospede: { hotel_id } },
    })
    return new Map(rows.map(row => [row.hospede_id, map_row(row)]))
  }

  async create(
    hotel_id: string,
    guest_id: string,
    address: GuestAddress
  ): Promise<GuestAddress> {
    const guest = await this.db.hospede.findFirst({
      where: { id: guest_id, hotel_id },
      select: { id: true },
    })
    if (!guest) throw new GuestNotFoundError()
    const row = await this.db.hospedeEndereco.create({
      data: { hospede_id: guest.id, ...to_data(address) },
    })
    return map_row(row)
  }

  async update(
    hotel_id: string,
    guest_id: string,
    address: GuestAddress
  ): Promise<GuestAddress | null> {
    const { count } = await this.db.hospedeEndereco.updateMany({
      where: { hospede_id: guest_id, hospede: { hotel_id } },
      data: to_data(address),
    })
    if (count === 0) return null
    return this.find_by_guest_id(hotel_id, guest_id)
  }

  async delete(hotel_id: string, guest_id: string): Promise<void> {
    await this.db.hospedeEndereco.deleteMany({
      where: { hospede_id: guest_id, hospede: { hotel_id } },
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
