import type { UF } from '@/app/types/uf'

export type NFCeDestinatario = { nome?: string } & (
  | { cpf: string }
  | { cnpj: string }
  | { id_estrangeiro: string }
)

export interface NFCeEndereco {
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cmun: string
  cidade: string
  estado: UF
  cep?: string
  telefone?: string
}
