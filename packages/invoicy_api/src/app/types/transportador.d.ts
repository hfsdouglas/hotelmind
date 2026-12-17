import type { UF } from '@/app/types/uf'

export type NFCeTransportador = {
  nome?: string
  inscricao_estadual?: string
  endereco?: string
  cidade?: string
  estado?: UF
} & ({ cnpj: string } | { cpf: string })
