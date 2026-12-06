export interface HotelAddress {
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cidade: string
  estado: string
  pais: string
  estrangeiro: boolean
  cmun: string | null
}

/** Hotel data and address. Settings and theme have their own contracts. */
export interface Hotel {
  id: string
  nome_hotel: string
  nome_fantasia: string
  razao_social: string
  cnpj: string
  email_comercial: string
  telefone_comercial: string
  celular: string | null
  website: string | null
  status: 'S' | 'N'
  endereco: HotelAddress | null
}
