import { useState } from 'react'
import {
  type DescontoDiarioOptions,
  type DescontosPayload,
  type NoiteBruta,
  useDescontoDiario,
} from '@/hooks/use_desconto_diario'
import { useDescontoPolicy } from '@/hooks/use_desconto_policy'

interface LimitModalState {
  open: boolean
  limit: number
  desconto: number
}

const MODAL_CLOSED: LimitModalState = { open: false, limit: 0, desconto: 0 }

/**
 * Per-night / general discount state plus the limit enforcement flow: blur out
 * of the discount inputs above the user's limit opens the master authorization
 * modal; the resulting token travels with the submit payload.
 */
export function useDescontoControl(
  noites: NoiteBruta[],
  options?: DescontoDiarioOptions
) {
  const policy = useDescontoPolicy()
  const desconto = useDescontoDiario(noites, options)
  const [token, setToken] = useState<string | null>(null)
  const [authorizedUntil, setAuthorizedUntil] = useState(0)
  const [modal, setModal] = useState<LimitModalState>(MODAL_CLOSED)

  const effective = desconto.percentual_efetivo
  const needsAuthorization = policy.exceedsLimit(effective)

  function openModal(percentual: number) {
    setModal({
      open: true,
      limit: policy.limite_desconto,
      desconto: percentual,
    })
  }

  /** Called when focus leaves every discount input. */
  function checkLimit() {
    if (!desconto.valid || !desconto.dirty) return
    if (!policy.exceedsLimit(effective)) return
    if (token && effective <= authorizedUntil) return
    openModal(effective)
  }

  function confirmAuthorization(new_token: string) {
    setToken(new_token)
    setAuthorizedUntil(modal.desconto)
    setModal(MODAL_CLOSED)
  }

  function cancelAuthorization() {
    desconto.clampToPercentual(policy.limite_desconto)
    setModal(MODAL_CLOSED)
  }

  /** The API refused the submit (403): ask for a (new) authorization. */
  function reopenOnApiRefusal() {
    setToken(null)
    setAuthorizedUntil(0)
    openModal(effective)
  }

  function buildPayload(): DescontosPayload & {
    token_autorizacao_desconto?: string
  } {
    const payload: DescontosPayload & {
      token_autorizacao_desconto?: string
    } = { ...desconto.buildPayload() }
    if (token && desconto.dirty && needsAuthorization) {
      payload.token_autorizacao_desconto = token
    }
    return payload
  }

  return {
    desconto,
    modal,
    checkLimit,
    confirmAuthorization,
    cancelAuthorization,
    reopenOnApiRefusal,
    buildPayload,
  }
}
