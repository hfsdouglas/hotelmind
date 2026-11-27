import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '@/contexts/auth_context'
import { LIMIT_10_POLICY, make_auth_session } from '@/tests/utils/auth_session'
import { useDiscountControl } from './use_discount_control'

const nights = [
  { data: '2026-12-01', gross_value: 200 },
  { data: '2026-12-02', gross_value: 200 },
  { data: '2026-12-03', gross_value: 200 },
]

// Saved discount of 15% on the 2nd night, authorized by a master (user limit is 10%).
const saved_above_limit = {
  nights: [
    { data: '2026-12-01', discount_percentage: 0, net_value: 200 },
    { data: '2026-12-02', discount_percentage: 15, net_value: 170 },
    { data: '2026-12-03', discount_percentage: 0, net_value: 200 },
  ],
  general: null,
}

function render_control(initial?: typeof saved_above_limit) {
  const value = {
    session: make_auth_session(LIMIT_10_POLICY),
    setSession: () => {},
    clearSession: () => {},
    isAuthenticated: true,
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  )
  return renderHook(() => useDiscountControl(nights, { initial }), { wrapper })
}

describe('useDiscountControl - registro salvo acima do limite (edição)', () => {
  it('does not open the limit modal for a saved discount above the limit that was not changed', () => {
    const { result } = render_control(saved_above_limit)

    expect(result.current.discount.effective_percentage).toBe(15)
    act(() => result.current.checkLimit())

    expect(result.current.modal.open).toBe(false)
  })

  it('sends no discount fields and no token while the saved discount is untouched', () => {
    const { result } = render_control(saved_above_limit)
    act(() => result.current.checkLimit())

    expect(result.current.buildPayload()).toEqual({})
  })

  it('opens the modal on blur after the user raises a discount above the limit', () => {
    const { result } = render_control(saved_above_limit)

    act(() => result.current.discount.setDailyDiscount(0, 12))
    act(() => result.current.checkLimit())

    expect(result.current.modal).toEqual({
      open: true,
      limit: 10,
      discount: 15,
    })
  })

  it('clamps the discounts to the user limit when the modal is cancelled', () => {
    const { result } = render_control(saved_above_limit)
    act(() => result.current.discount.setDailyDiscount(0, 12))
    act(() => result.current.checkLimit())

    act(() => result.current.cancelAuthorization())

    expect(result.current.modal.open).toBe(false)
    expect(
      result.current.discount.rows.map(r => r.discount_percentage)
    ).toEqual([10, 10, 0])
  })

  it('sends the token with the changed discounts after the master confirms', () => {
    const { result } = render_control(saved_above_limit)
    act(() => result.current.discount.setDailyDiscount(0, 12))
    act(() => result.current.checkLimit())

    act(() => result.current.confirmAuthorization('token-master'))

    expect(result.current.modal.open).toBe(false)
    expect(result.current.buildPayload()).toMatchObject({
      daily_discounts: [
        { data: '2026-12-01', discount_percentage: 12 },
        { data: '2026-12-02', discount_percentage: 15 },
      ],
      discount_authorization_token: 'token-master',
    })
  })

  it('drops the token once the changed discounts are back under the limit', () => {
    const { result } = render_control(saved_above_limit)
    act(() => result.current.discount.setDailyDiscount(0, 12))
    act(() => result.current.checkLimit())
    act(() => result.current.confirmAuthorization('token-master'))

    act(() => result.current.discount.setDailyDiscount(1, 5))
    act(() => result.current.discount.setDailyDiscount(0, 5))

    expect(result.current.buildPayload()).not.toHaveProperty(
      'discount_authorization_token'
    )
  })

  it('reopens the modal when the API refuses the submit with 403', () => {
    const { result } = render_control(saved_above_limit)
    act(() => result.current.discount.setDailyDiscount(0, 12))

    act(() => result.current.reopenOnApiRefusal())

    expect(result.current.modal.open).toBe(true)
    expect(result.current.modal.limit).toBe(10)
  })
})

describe('useDiscountControl - criação (sem initial)', () => {
  it('still opens the modal on blur when the typed discount exceeds the limit', () => {
    const { result } = render_control()

    act(() => result.current.discount.setDailyDiscount(0, 12))
    act(() => result.current.checkLimit())

    expect(result.current.modal.open).toBe(true)
    expect(result.current.modal.discount).toBe(12)
  })

  it('does not open the modal for a discount within the limit', () => {
    const { result } = render_control()

    act(() => result.current.discount.setDailyDiscount(0, 10))
    act(() => result.current.checkLimit())

    expect(result.current.modal.open).toBe(false)
  })
})
