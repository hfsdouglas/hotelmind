import type { CRTType, NFCeAmbiente } from '@hotelmind/contracts'
import type { UF } from '@/utils/uf'

interface EmitenteProps {
  id: string
  emitente_id: string
  cnpj: string
  razao_social: string
  nome_fantasia: string | null
  inscricao_estadual: string
  crt: CRTType
  cep: string
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cmun: string
  cidade: string
  estado: UF
  telefone: string | null
  ambiente: NFCeAmbiente
  certificado: string | null
  certificado_password: string | null
  csc_id: string | null
  csc_token: string | null
  created_at: Date
  updated_at: Date
}

export class Emitente {
  constructor(private props: EmitenteProps) {}
}
