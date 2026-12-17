import type { NFCeCRT } from '@/app/types/crt'
import type { UF } from '@/app/types/uf'

export interface NFCeEmitente {
  cnpj: string
  razao_social: string
  nome_fantasia: string | null
  inscricao_estadual: string
  crt: NFCeCRT
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cmun: string
  cidade: string
  estado: UF
  telefone: string | null
}
