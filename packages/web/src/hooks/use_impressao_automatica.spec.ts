import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useImpressaoAutomatica } from './use_impressao_automatica'

describe('useImpressaoAutomatica', () => {
  it('does not print while not ready', () => {
    const imprimir = vi.fn()

    renderHook(() => useImpressaoAutomatica({ pronto: false, imprimir }))

    expect(imprimir).not.toHaveBeenCalled()
  })

  it('prints once when it becomes ready', () => {
    const imprimir = vi.fn()
    const { rerender } = renderHook(
      ({ pronto }) => useImpressaoAutomatica({ pronto, imprimir }),
      { initialProps: { pronto: false } }
    )

    rerender({ pronto: true })

    expect(imprimir).toHaveBeenCalledTimes(1)
  })

  it('does not print again on later rerenders or readiness flips', () => {
    const imprimir = vi.fn()
    const { rerender } = renderHook(
      ({ pronto }) => useImpressaoAutomatica({ pronto, imprimir }),
      { initialProps: { pronto: false } }
    )

    rerender({ pronto: true })
    rerender({ pronto: true })
    rerender({ pronto: false })
    rerender({ pronto: true })

    expect(imprimir).toHaveBeenCalledTimes(1)
  })

  it('prints once when mounted already ready', () => {
    const imprimir = vi.fn()

    renderHook(() => useImpressaoAutomatica({ pronto: true, imprimir }))

    expect(imprimir).toHaveBeenCalledTimes(1)
  })
})
