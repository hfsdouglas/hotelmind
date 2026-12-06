import type { Address } from './address'
import type { HotelTema } from './hotel_tema'

export interface HotelProps {
  id: string
  nome_hotel: string
  nome_fantasia: string
  razao_social: string
  cnpj: string
  email_comercial: string
  telefone_comercial: string
  celular?: string | null
  website?: string | null
  status?: string
  /** Loaded for a single hotel only, never in lists. */
  endereco?: Address | null

  tema?: HotelTema | null
}

export class Hotel {
  readonly id: string
  readonly nome_hotel: string
  readonly nome_fantasia: string
  readonly razao_social: string
  readonly cnpj: string
  readonly email_comercial: string
  readonly telefone_comercial: string
  readonly celular: string | null
  readonly website: string | null
  readonly status: string
  readonly endereco: Address | null

  readonly tema: HotelTema | null

  constructor(props: HotelProps) {
    this.id = props.id
    this.nome_hotel = props.nome_hotel
    this.nome_fantasia = props.nome_fantasia
    this.razao_social = props.razao_social
    this.cnpj = props.cnpj
    this.email_comercial = props.email_comercial
    this.telefone_comercial = props.telefone_comercial
    this.celular = props.celular ?? null
    this.website = props.website ?? null
    this.status = props.status ?? 'S'
    this.endereco = props.endereco ?? null

    this.tema = props.tema ?? null
  }

  static create(props: HotelProps): Hotel {
    return new Hotel(props)
  }
}
