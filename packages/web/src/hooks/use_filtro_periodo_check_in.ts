import { useCallback, useTransition } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ajustar_periodo,
  type CampoPeriodo,
  PARAM_CHECK_IN_ATE,
  PARAM_CHECK_IN_DE,
  resolver_periodo_check_in,
} from '@/lib/periodo_check_in'

export function useFiltroPeriodoCheckIn() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const periodo = resolver_periodo_check_in(
    {
      de: searchParams.get(PARAM_CHECK_IN_DE),
      ate: searchParams.get(PARAM_CHECK_IN_ATE),
    },
    new Date()
  )

  const setPeriodo = useCallback(
    (campo: CampoPeriodo, valor: string) => {
      if (!valor) return
      const proximo = ajustar_periodo(periodo, campo, valor)
      startTransition(() => {
        setSearchParams(prev => {
          const next = new URLSearchParams(prev)
          next.set(PARAM_CHECK_IN_DE, proximo.check_in_de)
          next.set(PARAM_CHECK_IN_ATE, proximo.check_in_ate)
          next.set('pagina', '1')
          return next
        })
      })
    },
    [periodo, setSearchParams]
  )

  return {
    check_in_de: periodo.check_in_de,
    check_in_ate: periodo.check_in_ate,
    setPeriodo,
    isPending,
  }
}
