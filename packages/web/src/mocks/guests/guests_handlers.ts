import type { Guest, GuestInput } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

// The mock API answers as the hotel of the logged-in user. Records of another
// hotel stay in the store only to prove tenant scoping (never listed, 404 by id).
const CURRENT_HOTEL_ID = 'hotel-1'
const OTHER_HOTEL_ID = 'hotel-2'

export const OTHER_HOTEL_GUEST_ID = 'guest-hotel-b'
export const LINKED_GUEST_ID = 'guest-linked'

export const GUEST_NOT_FOUND_MESSAGE = 'Hóspede não encontrado.'
export const GUEST_DOCUMENT_CONFLICT_MESSAGE =
  'Já existe hóspede com este documento.'
export const guest_linked_message = (count: number) =>
  `Hóspede vinculado a ${count} reserva(s); não pode ser excluído.`

type StoredGuest = Guest & { hotel_id: string; reservation_links: number }

const TIMESTAMP = '2026-11-01T12:00:00.000Z'

function make_guest(
  overrides: Partial<StoredGuest> & Pick<Guest, 'id' | 'nome_completo'>
): StoredGuest {
  return {
    hotel_id: CURRENT_HOTEL_ID,
    reservation_links: 0,
    tipo_documento: null,
    numero_documento: null,
    data_nascimento: null,
    nacionalidade: null,
    sexo: null,
    profissao: null,
    telefone: null,
    email: null,
    endereco: null,
    created_at: TIMESTAMP,
    updated_at: TIMESTAMP,
    ...overrides,
  }
}

function seed(): StoredGuest[] {
  return [
    make_guest({
      id: 'guest-1',
      nome_completo: 'Maria Silva',
      tipo_documento: 'cpf',
      numero_documento: '52998224725',
      data_nascimento: '1990-05-20',
      nacionalidade: 'Brasileira',
      sexo: 'Feminino',
      telefone: '11999990001',
      email: 'maria@example.com',
      endereco: {
        logradouro: 'Rua das Flores',
        numero_endereco: '10',
        complemento: null,
        bairro: 'Centro',
        cidade: 'São Paulo',
        estado: 'SP',
        cep: '01001000',
        pais_residencia: 'Brasil',
        estrangeiro: false,
        cmun: '3550308',
      },
    }),
    make_guest({
      id: 'guest-2',
      nome_completo: 'João Souza',
      tipo_documento: 'passaporte',
      numero_documento: 'AB123456',
      telefone: '21988887777',
      email: 'joao@example.com',
    }),
    make_guest({
      id: LINKED_GUEST_ID,
      nome_completo: 'Carlos Pereira',
      tipo_documento: 'rg',
      numero_documento: '12.345.678-9',
      reservation_links: 2,
    }),
    make_guest({
      id: OTHER_HOTEL_GUEST_ID,
      hotel_id: OTHER_HOTEL_ID,
      nome_completo: 'Hóspede Outro Hotel',
      tipo_documento: 'cpf',
      numero_documento: '11144477735',
      email: 'outro@example.com',
    }),
  ]
}

let guests: StoredGuest[] = seed()
let next_id = 1

/** Restores the seeded store; called after each Vitest test. */
export function reset_guests_store() {
  guests = seed()
  next_id = 1
}

function to_response({
  hotel_id: _hotel_id,
  reservation_links: _links,
  ...guest
}: StoredGuest): Guest {
  return guest
}

function own_guests() {
  return guests.filter(g => g.hotel_id === CURRENT_HOTEL_ID)
}

function find_own(id: string) {
  return own_guests().find(g => g.id === id)
}

function not_found() {
  return HttpResponse.json(
    { message: GUEST_NOT_FOUND_MESSAGE },
    { status: 404 }
  )
}

function normalize_document(input: GuestInput) {
  const numero = input.numero_documento ?? null
  if (!numero) return null
  return input.tipo_documento === 'cpf'
    ? numero.replace(/\D/g, '')
    : numero.trim()
}

function has_document_conflict(input: GuestInput, ignore_id?: string) {
  const numero = normalize_document(input)
  if (!input.tipo_documento || !numero) return false
  return own_guests().some(
    g =>
      g.id !== ignore_id &&
      g.tipo_documento === input.tipo_documento &&
      g.numero_documento === numero
  )
}

function conflict() {
  return HttpResponse.json(
    { message: GUEST_DOCUMENT_CONFLICT_MESSAGE },
    { status: 409 }
  )
}

// Mirrors the API storage rules: Brazilian phone as digits, international
// phone as + and digits; CEP by the address `estrangeiro` flag (digits when
// false, trimmed when true) and `cmun` null for foreign addresses.
function normalize_phone(value: string | null | undefined) {
  const trimmed = value?.trim()
  if (!trimmed) return null
  const digits = trimmed.replace(/\D/g, '')
  return trimmed.startsWith('+') ? `+${digits}` : digits
}

function normalize_cep(value: string | null | undefined, estrangeiro: boolean) {
  const trimmed = value?.trim()
  if (!trimmed) return null
  return estrangeiro ? trimmed : trimmed.replace(/\D/g, '')
}

function from_input(
  input: GuestInput
): Omit<
  StoredGuest,
  'id' | 'hotel_id' | 'reservation_links' | 'created_at' | 'updated_at'
> {
  return {
    nome_completo: input.nome_completo.trim(),
    tipo_documento: input.tipo_documento ?? null,
    numero_documento: normalize_document(input),
    data_nascimento: input.data_nascimento ?? null,
    nacionalidade: input.nacionalidade ?? null,
    sexo: input.sexo ?? null,
    profissao: input.profissao ?? null,
    telefone: normalize_phone(input.telefone),
    email: input.email || null,
    endereco: input.endereco
      ? {
          ...input.endereco,
          cep: normalize_cep(
            input.endereco.cep,
            input.endereco.estrangeiro ?? false
          ),
          estrangeiro: input.endereco.estrangeiro ?? false,
          cmun: input.endereco.estrangeiro
            ? null
            : (input.endereco.cmun ?? null),
        }
      : null,
  }
}

const SORTABLE = ['nome_completo', 'numero_documento', 'created_at'] as const

export const guests_handlers = [
  http.get(`${BASE_URL}/guests`, ({ request }) => {
    const params = new URL(request.url).searchParams
    const pagina = Number(params.get('pagina') ?? 1)
    const limite = Number(params.get('limite') ?? 50)
    const busca = params.get('busca')?.toLowerCase().trim()
    const ordenar_por_param = params.get('ordenar_por') ?? 'nome_completo'
    const ordenar_por = (SORTABLE as readonly string[]).includes(
      ordenar_por_param
    )
      ? (ordenar_por_param as (typeof SORTABLE)[number])
      : 'nome_completo'
    const direcao = params.get('direcao') === 'desc' ? -1 : 1

    const filtered = own_guests().filter(g => {
      if (!busca) return true
      return [g.nome_completo, g.numero_documento, g.email, g.telefone].some(
        field => field?.toLowerCase().includes(busca)
      )
    })
    const sorted = [...filtered].sort(
      (a, b) =>
        (a[ordenar_por] ?? '').localeCompare(b[ordenar_por] ?? '', 'pt-BR') *
        direcao
    )
    const total = sorted.length
    const data = sorted
      .slice((pagina - 1) * limite, pagina * limite)
      .map(to_response)

    return HttpResponse.json({
      data,
      meta: {
        pagina,
        limite,
        total,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    })
  }),

  http.get(`${BASE_URL}/guests/:id`, ({ params }) => {
    const guest = find_own(String(params.id))
    return guest ? HttpResponse.json(to_response(guest)) : not_found()
  }),

  http.post(`${BASE_URL}/guests`, async ({ request }) => {
    const input = (await request.json()) as GuestInput
    if (has_document_conflict(input)) return conflict()

    const guest: StoredGuest = {
      ...from_input(input),
      id: `guest-new-${next_id++}`,
      hotel_id: CURRENT_HOTEL_ID,
      reservation_links: 0,
      created_at: TIMESTAMP,
      updated_at: TIMESTAMP,
    }
    guests.push(guest)
    return HttpResponse.json(to_response(guest), { status: 201 })
  }),

  http.put(`${BASE_URL}/guests/:id`, async ({ params, request }) => {
    const current = find_own(String(params.id))
    if (!current) return not_found()

    const input = (await request.json()) as GuestInput
    if (has_document_conflict(input, current.id)) return conflict()

    const updated: StoredGuest = { ...current, ...from_input(input) }
    guests = guests.map(g => (g.id === current.id ? updated : g))
    return HttpResponse.json(to_response(updated))
  }),

  http.delete(`${BASE_URL}/guests/:id`, ({ params }) => {
    const current = find_own(String(params.id))
    if (!current) return not_found()

    if (current.reservation_links > 0) {
      return HttpResponse.json(
        { message: guest_linked_message(current.reservation_links) },
        { status: 409 }
      )
    }

    guests = guests.filter(g => g.id !== current.id)
    return new HttpResponse(null, { status: 204 })
  }),
]
