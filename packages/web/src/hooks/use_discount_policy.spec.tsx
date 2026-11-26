import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '@/contexts/auth_context'
import {
  type DiscountPolicySession,
  LIMIT_10_POLICY,
  MASTER_POLICY,
  make_auth_session,
  UNLIMITED_POLICY,
} from '@/tests/utils/auth_session'
import { useDiscountPolicy } from './use_discount_policy'

function render_policy(policy: DiscountPolicySession | null) {
  const value = {
    session: policy ? make_auth_session(policy) : null,
    setSession: () => {},
    clearSession: () => {},
    isAuthenticated: policy !== null,
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  )
  return renderHook(() => useDiscountPolicy(), { wrapper }).result.current
}

describe('useDiscountPolicy', () => {
  it('exposes the policy of the session user', () => {
    const policy = render_policy(LIMIT_10_POLICY)

    expect(policy.master).toBe(false)
    expect(policy.unlimited_discount).toBe(false)
    expect(policy.discount_limit).toBe(10)
  })

  it('is not unlimited for a common user with a limit', () => {
    expect(render_policy(LIMIT_10_POLICY).unlimited).toBe(false)
  })

  it('is unlimited for a master user', () => {
    expect(render_policy(MASTER_POLICY).unlimited).toBe(true)
  })

  it('is unlimited for a user with the unlimited discount permission', () => {
    expect(render_policy(UNLIMITED_POLICY).unlimited).toBe(true)
  })

  it('exceeds the limit only above it (exactly at the limit is allowed)', () => {
    const policy = render_policy(LIMIT_10_POLICY)

    expect(policy.exceedsLimit(10)).toBe(false)
    expect(policy.exceedsLimit(10.01)).toBe(true)
    expect(policy.exceedsLimit(0)).toBe(false)
  })

  it('never exceeds the limit for master and unlimited users', () => {
    expect(render_policy(MASTER_POLICY).exceedsLimit(100)).toBe(false)
    expect(render_policy(UNLIMITED_POLICY).exceedsLimit(100)).toBe(false)
  })

  it('treats a user without policy fields as limit 0 (any discount needs authorization)', () => {
    const value = {
      session: {
        ...make_auth_session(LIMIT_10_POLICY),
        user: {
          id: 'user-1',
          nome_completo: 'Test User',
          email: 'test@example.com',
          hotel_id: 'hotel-1',
          grupos_ids: null,
        },
      },
      setSession: () => {},
      clearSession: () => {},
      isAuthenticated: true,
    }
    const wrapper = ({ children }: { children: ReactNode }) => (
      <AuthContext.Provider value={value as never}>
        {children}
      </AuthContext.Provider>
    )

    const policy = renderHook(() => useDiscountPolicy(), { wrapper }).result
      .current

    expect(policy.discount_limit).toBe(0)
    expect(policy.unlimited).toBe(false)
    expect(policy.exceedsLimit(0.01)).toBe(true)
  })

  it('treats the absence of a session as limit 0 without throwing', () => {
    const policy = render_policy(null)

    expect(policy.unlimited).toBe(false)
    expect(policy.exceedsLimit(1)).toBe(true)
  })
})
