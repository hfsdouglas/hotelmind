export type TipoDocumento = 'cpf' | 'rg' | 'passaporte' | 'outro'

export interface GuestAddress {
  logradouro: string | null
  numero_endereco: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cep: string | null
  pais_residencia: string | null
  estrangeiro: boolean
  cmun: string | null
}

/** Write shape: `estrangeiro` defaults to false and `cmun` to null. */
export type GuestAddressInput = Omit<GuestAddress, 'estrangeiro' | 'cmun'> &
  Partial<Pick<GuestAddress, 'estrangeiro' | 'cmun'>>

export interface Guest {
  id: string
  nome_completo: string
  tipo_documento: TipoDocumento | null
  numero_documento: string | null
  data_nascimento: string | null // YYYY-MM-DD
  nacionalidade: string | null
  sexo: string | null
  profissao: string | null
  telefone: string | null
  email: string | null
  endereco: GuestAddress | null
  created_at: string
  updated_at: string
}

type GuestOptionalFields =
  | 'tipo_documento'
  | 'numero_documento'
  | 'data_nascimento'
  | 'nacionalidade'
  | 'sexo'
  | 'profissao'
  | 'telefone'
  | 'email'

export type GuestInput = { nome_completo: string } & {
  [K in GuestOptionalFields]?: Guest[K]
} & {
  endereco?: GuestAddressInput | null
}
