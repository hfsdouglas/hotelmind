export interface Address {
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
