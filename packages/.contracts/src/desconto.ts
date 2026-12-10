export type DescontoTipo = 'percentual' | 'valor'

export interface DescontoGeralInput {
  tipo: DescontoTipo
  valor: number
}

export interface DescontoDiarioInput {
  data: string
  pcdesconto: number
}

export interface DescontoPolicy {
  master: boolean
  desconto_ilimitado: boolean
  limite_desconto: number
}

export interface DescontoAuthorizationPayload {
  usuario_master_id: string
  senha: string
}

export interface DescontoAuthorizationResponse {
  token: string
  expira_em: string
}

export interface MasterUserSummary {
  id: string
  nome_completo: string
}
