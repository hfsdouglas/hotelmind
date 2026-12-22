import type { AmbienteType, CrtType, UFType } from '@/core/entities/emitente'

export interface EmitenteRequest {
  emitente_id: string
  cnpj: string
  razao_social: string
  nome_fantasia?: string | null
  inscricao_estadual: string
  crt: CrtType
  cep: string
  logradouro: string
  numero: string
  complemento?: string | null
  bairro: string
  cmun: string
  cidade: string
  estado: UFType
  telefone?: string | null
  email?: string | null
  inscricao_municipal?: string | null
  reg_ap_trib_sn?: 1 | 2 | 3 | null
  reg_esp_trib?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  ambiente?: AmbienteType
  certificado?: string | null
  certificado_password?: string | null
  csc_id?: string | null
  csc_token?: string | null
  invoicy_secret?: string | null // hash bcrypt
}

export interface EmitenteResponse {
  id: string
  emitente_id: string
  cnpj: string
  razao_social: string
  nome_fantasia: string | null
  inscricao_estadual: string
  crt: CrtType
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cmun: string
  cidade: string
  estado: UFType
  telefone: string | null
  email: string | null
  inscricao_municipal: string | null
  reg_ap_trib_sn: 1 | 2 | 3 | null
  reg_esp_trib: 0 | 1 | 2 | 3 | 4 | 5 | 6
  ambiente: AmbienteType
  csc_id: string | null
  invoicy_key: string
  created_at: Date
  updated_at: Date
}

export interface EmitenteRepository {
  find_by_emitente_id(emitente_id: string): Promise<EmitenteResponse | null>
  /** Devolve o certificado e a senha como foram salvos, criptografados. */
  get_certificado_password(
    emitente_id: string
  ): Promise<Pick<
    EmitenteRequest,
    'certificado' | 'certificado_password'
  > | null>
  create(data: EmitenteRequest): Promise<EmitenteResponse>
  update(
    emitente_id: string,
    data: Partial<Omit<EmitenteRequest, 'emitente_id'>>
  ): Promise<EmitenteResponse>
  delete(emitente_id: string): Promise<void>
}
