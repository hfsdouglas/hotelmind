import type { ReactNode } from 'react'
import { vi } from 'vitest'
import { AuthContext } from '@/contexts/auth_context'

export interface DiscountPolicySession {
  master: boolean
  unlimited_discount: boolean
  discount_limit: number
}

export const LIMIT_10_POLICY: DiscountPolicySession = {
  master: false,
  unlimited_discount: false,
  discount_limit: 10,
}

export const MASTER_POLICY: DiscountPolicySession = {
  master: true,
  unlimited_discount: true,
  discount_limit: 0,
}

export const UNLIMITED_POLICY: DiscountPolicySession = {
  master: false,
  unlimited_discount: true,
  discount_limit: 0,
}

/** Session whose user carries the effective discount policy (spec 042). */
export function make_auth_session(policy: DiscountPolicySession) {
  return {
    user: {
      id: 'user-1',
      nome_completo: 'Test User',
      email: 'test@example.com',
      hotel_id: 'hotel-1',
      grupos_ids: null,
      ...policy,
    },
    hotel: {
      id: 'hotel-1',
      nome_hotel: 'Hotel Teste',
      nome_fantasia: 'Hotel Teste',
      cnpj: '00.000.000/0001-00',
    },
    rotas: [],
  }
}

/** Provides an authenticated session with the given policy to the tree. */
export function AuthSessionProvider({
  policy,
  children,
}: {
  policy: DiscountPolicySession
  children: ReactNode
}) {
  const value = {
    session: make_auth_session(policy),
    setSession: vi.fn(),
    clearSession: vi.fn(),
    isAuthenticated: true,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
