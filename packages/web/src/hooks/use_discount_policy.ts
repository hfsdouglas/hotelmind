import { useContext } from 'react'
import { AuthContext } from '@/contexts/auth_context'

function to_cents_value(value: number) {
  return Math.round(value * 100)
}

/**
 * Effective discount policy of the session user. Safe without a session or an
 * AuthProvider: it falls back to limit 0 (any discount needs authorization).
 */
export function useDiscountPolicy() {
  const session = useContext(AuthContext)?.session
  const user = session?.user as
    | {
        master?: boolean
        unlimited_discount?: boolean
        discount_limit?: number
      }
    | undefined

  const master = user?.master ?? false
  const unlimited_discount = user?.unlimited_discount ?? false
  const discount_limit = Number(user?.discount_limit ?? 0)
  const unlimited = master || unlimited_discount

  function exceedsLimit(percentage: number) {
    if (unlimited) return false
    return to_cents_value(percentage) > to_cents_value(discount_limit)
  }

  return {
    master,
    unlimited_discount,
    discount_limit,
    unlimited,
    exceedsLimit,
  }
}
