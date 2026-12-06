export interface UserAddress {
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

export interface UserProps {
  id: string
  nome_completo: string
  email: string
  /** Null until the user defines a password; such a user cannot sign in. */
  senha?: string | null
  nascimento: Date
  genero: string
  celular: string
  cpf: string
  avatar?: string | null
  /** Loaded for a single user only, never in lists. */
  endereco?: UserAddress | null
  created_at?: Date
  updated_at?: Date
}

/** Platform operator: the users of the admin system. */
export class User {
  readonly id: string
  readonly nome_completo: string
  readonly email: string
  readonly senha: string | null
  readonly nascimento: Date
  readonly genero: string
  readonly celular: string
  readonly cpf: string
  readonly avatar: string | null
  readonly endereco: UserAddress | null
  readonly created_at: Date
  readonly updated_at: Date

  constructor(props: UserProps) {
    this.id = props.id
    this.nome_completo = props.nome_completo
    this.email = props.email
    this.senha = props.senha ?? null
    this.nascimento = props.nascimento
    this.genero = props.genero
    this.celular = props.celular
    this.cpf = props.cpf
    this.avatar = props.avatar ?? null
    this.endereco = props.endereco ?? null
    this.created_at = props.created_at ?? new Date()
    this.updated_at = props.updated_at ?? new Date()
  }

  get first_name(): string {
    return this.nome_completo.trim().split(' ')[0] ?? ''
  }
}
