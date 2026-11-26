export type DiscountType = 'percentual' | 'valor'

export interface GeneralDiscountInput {
  type: DiscountType
  value: number
}

export interface DailyDiscountInput {
  data: string
  discount_percentage: number
}

export interface DiscountPolicy {
  master: boolean
  unlimited_discount: boolean
  discount_limit: number
}

export interface DiscountAuthorizationPayload {
  master_user_id: string
  password: string
}

export interface DiscountAuthorizationResponse {
  token: string
  expires_at: string
}

export interface MasterUserSummary {
  id: string
  nome_completo: string
}
