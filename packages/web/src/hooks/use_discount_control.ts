import { useState } from 'react'
import {
  type DailyDiscountOptions,
  type DiscountsPayload,
  type GrossNight,
  useDailyDiscount,
} from '@/hooks/use_daily_discount'
import { useDiscountPolicy } from '@/hooks/use_discount_policy'

interface LimitModalState {
  open: boolean
  limit: number
  discount: number
}

const MODAL_CLOSED: LimitModalState = { open: false, limit: 0, discount: 0 }

/**
 * Per-night / general discount state plus the limit enforcement flow: blur out
 * of the discount inputs above the user's limit opens the master authorization
 * modal; the resulting token travels with the submit payload.
 */
export function useDiscountControl(
  nights: GrossNight[],
  options?: DailyDiscountOptions
) {
  const policy = useDiscountPolicy()
  const discount = useDailyDiscount(nights, options)
  const [token, setToken] = useState<string | null>(null)
  const [authorizedUntil, setAuthorizedUntil] = useState(0)
  const [modal, setModal] = useState<LimitModalState>(MODAL_CLOSED)

  const effective = discount.effective_percentage
  const needsAuthorization = policy.exceedsLimit(effective)

  function openModal(percentage: number) {
    setModal({
      open: true,
      limit: policy.discount_limit,
      discount: percentage,
    })
  }

  /** Called when focus leaves every discount input. */
  function checkLimit() {
    if (!discount.valid || !discount.dirty) return
    if (!policy.exceedsLimit(effective)) return
    if (token && effective <= authorizedUntil) return
    openModal(effective)
  }

  function confirmAuthorization(new_token: string) {
    setToken(new_token)
    setAuthorizedUntil(modal.discount)
    setModal(MODAL_CLOSED)
  }

  function cancelAuthorization() {
    discount.clampToPercentage(policy.discount_limit)
    setModal(MODAL_CLOSED)
  }

  /** The API refused the submit (403): ask for a (new) authorization. */
  function reopenOnApiRefusal() {
    setToken(null)
    setAuthorizedUntil(0)
    openModal(effective)
  }

  function buildPayload(): DiscountsPayload & {
    discount_authorization_token?: string
  } {
    const payload: DiscountsPayload & {
      discount_authorization_token?: string
    } = { ...discount.buildPayload() }
    if (token && discount.dirty && needsAuthorization) {
      payload.discount_authorization_token = token
    }
    return payload
  }

  return {
    discount,
    modal,
    checkLimit,
    confirmAuthorization,
    cancelAuthorization,
    reopenOnApiRefusal,
    buildPayload,
  }
}
