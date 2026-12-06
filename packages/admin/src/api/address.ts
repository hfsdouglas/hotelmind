export interface Address {
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  estado: string
  pais: string
  estrangeiro: boolean
  cmun: string
}

export type SavedAddress = Omit<Address, 'complemento' | 'cmun'> & {
  complemento: string | null
  cmun: string | null
}
