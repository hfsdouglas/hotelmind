import type { TipoDocumento } from '@hotelmind/contracts'
import type {
  GuestContactQuery,
  GuestPaginationInput,
  GuestRecord,
  GuestRecordInput,
  IGuestRepository,
} from '@/core/repositories/guests/guest.repository'
import type { PaginatedResult } from '@/core/repositories/pagination'

type StoredGuest = GuestRecord & { hotel_id: string }

function to_guest({ hotel_id: _hotel_id, ...guest }: StoredGuest): GuestRecord {
  return { ...guest }
}

function from_input(data: GuestRecordInput) {
  return {
    nome_completo: data.nome_completo,
    tipo_documento: data.tipo_documento ?? null,
    numero_documento: data.numero_documento ?? null,
    data_nascimento: data.data_nascimento ?? null,
    nacionalidade: data.nacionalidade ?? null,
    sexo: data.sexo ?? null,
    profissao: data.profissao ?? null,
    telefone: data.telefone ?? null,
    email: data.email ?? null,
  }
}

function compare_nullable(a: string | null, b: string | null): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a.localeCompare(b, 'pt-BR')
}

export class InMemoryGuestRepository implements IGuestRepository {
  private guests: StoredGuest[] = []
  private reservation_links = new Map<string, number>()
  private quote_links = new Map<string, number>()

  /** Test helper: simulates ReservaHospede rows linked to the guest. */
  set_reservation_links(guest_id: string, count: number) {
    this.reservation_links.set(guest_id, count)
  }

  /** Test helper: simulates Orcamento rows linked to the guest. */
  set_quote_links(guest_id: string, count: number) {
    this.quote_links.set(guest_id, count)
  }

  async list(
    hotel_id: string,
    pagination: GuestPaginationInput
  ): Promise<PaginatedResult<GuestRecord>> {
    const {
      pagina,
      limite,
      busca,
      ordenar_por = 'nome_completo',
      direcao = 'asc',
    } = pagination

    let filtered = this.guests.filter(g => g.hotel_id === hotel_id)

    const term = busca?.trim().toLowerCase()
    if (term) {
      const digits = term.replace(/\D/g, '')
      filtered = filtered.filter(
        g =>
          [g.nome_completo, g.numero_documento, g.email, g.telefone].some(
            value => value?.toLowerCase().includes(term)
          ) ||
          (digits.length > 0 &&
            [g.numero_documento, g.telefone].some(value =>
              value?.includes(digits)
            ))
      )
    }

    const factor = direcao === 'desc' ? -1 : 1
    const sorted = [...filtered].sort(
      (a, b) => factor * compare_nullable(a[ordenar_por], b[ordenar_por])
    )

    const total = sorted.length
    const start = (pagina - 1) * limite

    return {
      data: sorted.slice(start, start + limite).map(to_guest),
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async find_by_id(hotel_id: string, id: string): Promise<GuestRecord | null> {
    const guest = this.guests.find(g => g.id === id && g.hotel_id === hotel_id)
    return guest ? to_guest(guest) : null
  }

  async find_by_document(
    hotel_id: string,
    tipo_documento: TipoDocumento,
    numero_documento: string
  ): Promise<GuestRecord | null> {
    const guest = this.guests.find(
      g =>
        g.hotel_id === hotel_id &&
        g.tipo_documento === tipo_documento &&
        g.numero_documento === numero_documento
    )
    return guest ? to_guest(guest) : null
  }

  async create(hotel_id: string, data: GuestRecordInput): Promise<GuestRecord> {
    const now = new Date().toISOString()
    const guest: StoredGuest = {
      id: crypto.randomUUID(),
      hotel_id,
      ...from_input(data),
      created_at: now,
      updated_at: now,
    }
    this.guests.push(guest)
    return to_guest(guest)
  }

  async update(
    hotel_id: string,
    id: string,
    data: GuestRecordInput
  ): Promise<GuestRecord | null> {
    const index = this.guests.findIndex(
      g => g.id === id && g.hotel_id === hotel_id
    )
    if (index === -1) return null

    const updated: StoredGuest = {
      ...this.guests[index],
      ...from_input(data),
      updated_at: new Date().toISOString(),
    }
    this.guests[index] = updated
    return to_guest(updated)
  }

  async delete(hotel_id: string, id: string): Promise<void> {
    this.guests = this.guests.filter(
      g => !(g.id === id && g.hotel_id === hotel_id)
    )
    this.reservation_links.delete(id)
    this.quote_links.delete(id)
  }

  async count_reservation_links(hotel_id: string, id: string): Promise<number> {
    const exists = this.guests.some(g => g.id === id && g.hotel_id === hotel_id)
    return exists ? (this.reservation_links.get(id) ?? 0) : 0
  }

  async find_by_contact(
    hotel_id: string,
    contact: GuestContactQuery,
    limit = 2
  ): Promise<GuestRecord[]> {
    const email = contact.email?.toLowerCase()
    return this.guests
      .filter(g => {
        if (g.hotel_id !== hotel_id) return false
        if (contact.telefone !== undefined)
          return g.telefone === contact.telefone
        if (email !== undefined) return g.email?.toLowerCase() === email
        return false
      })
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .slice(0, limit)
      .map(to_guest)
  }

  async count_quote_links(hotel_id: string, id: string): Promise<number> {
    const exists = this.guests.some(g => g.id === id && g.hotel_id === hotel_id)
    return exists ? (this.quote_links.get(id) ?? 0) : 0
  }
}
