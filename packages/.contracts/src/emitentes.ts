import type { NFCeAmbiente } from './nfces.js'

/**
 * Código de Regime Tributário
 * 1 = Simples Nacional
 * 2 = Simples com excesso de sublimite
 * 3 = Regime Normal
 * 4 = MEI
 * */
export type EmitenteCRT = 1 | 2 | 3 | 4

export interface Emitente {
  id: string
  emitente_id: string
  cnpj: string
  razao_social: string
  nome_fantasia: string | null
  inscricao_estadual: string
  crt: EmitenteCRT
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cmun: string
  cidade: string
  estado: string
  telefone: string | null
  ambiente: NFCeAmbiente
  csc_id: string | null
  possui_certificado: boolean
  possui_csc_token: boolean
  created_at: string
  updated_at: string
}

type EmitenteOptionalFields =
  | 'nome_fantasia'
  | 'complemento'
  | 'telefone'
  | 'ambiente'
  | 'csc_id'

type EmitenteRequiredFields =
  | 'emitente_id'
  | 'cnpj'
  | 'razao_social'
  | 'inscricao_estadual'
  | 'crt'
  | 'cep'
  | 'logradouro'
  | 'numero'
  | 'bairro'
  | 'cmun'
  | 'cidade'
  | 'estado'

export type EmitenteInput = Pick<Emitente, EmitenteRequiredFields> &
  Partial<Pick<Emitente, EmitenteOptionalFields>> & {
    certificado?: string | null
    certificado_password?: string | null
    csc_token?: string | null
  }

export type UpdateEmitenteInput = Omit<EmitenteInput, 'emitente_id'>

export type EmitenteSemSegredos = Omit<
  Emitente,
  'possui_certificado' | 'possui_csc_token' | 'created_at' | 'updated_at'
> & {
  created_at: Date
  updated_at: Date
}
