import { useContext } from 'react'
import { AuthContext } from '@/contexts/auth_context'

function to_cents_value(value: number) {
  return Math.round(value * 100)
}

/**
 * Effective discount policy of the session user. Safe without a session or an
 * AuthProvider: it falls back to limit 0 (any discount needs authorization).
 */
export function useDescontoPolicy() {
  const session = useContext(AuthContext)?.session
  const user = session?.user as
    | {
        master?: boolean
        desconto_ilimitado?: boolean
        limite_desconto?: number
      }
    | undefined

  const master = user?.master ?? false
  const desconto_ilimitado = user?.desconto_ilimitado ?? false
  const limite_desconto = Number(user?.limite_desconto ?? 0)
  const unlimited = master || desconto_ilimitado

  function exceedsLimit(percentual: number) {
    if (unlimited) return false
    return to_cents_value(percentual) > to_cents_value(limite_desconto)
  }

  return {
    master,
    desconto_ilimitado,
    limite_desconto,
    unlimited,
    exceedsLimit,
  }
}
