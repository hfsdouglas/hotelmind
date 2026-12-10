export type TipoDocumento = 'cpf' | 'rg' | 'passaporte' | 'outro'

export interface HospedeEndereco {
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
export type HospedeEnderecoInput = Omit<
  HospedeEndereco,
  'estrangeiro' | 'cmun'
> &
  Partial<Pick<HospedeEndereco, 'estrangeiro' | 'cmun'>>

export interface Hospede {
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
  endereco: HospedeEndereco | null
  created_at: string
  updated_at: string
}

type HospedeOptionalFields =
  | 'tipo_documento'
  | 'numero_documento'
  | 'data_nascimento'
  | 'nacionalidade'
  | 'sexo'
  | 'profissao'
  | 'telefone'
  | 'email'

export type HospedeInput = { nome_completo: string } & {
  [K in HospedeOptionalFields]?: Hospede[K]
} & {
  endereco?: HospedeEnderecoInput | null
}

/** Exact contact lookup: exactly one of `telefone` or `email`. */
export type HospedeLookupParams = { telefone: string } | { email: string }

/** `hospede` is set only on a single match; `ambiguo` is true on 2+ matches. */
export interface HospedeLookupResult {
  hospede: Hospede | null
  ambiguo: boolean
}

/** Minimal guest reference linked to another resource. */
export interface HospedeSummary {
  id: string
  nome_completo: string
}
