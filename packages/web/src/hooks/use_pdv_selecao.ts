import { useCallback, useTransition } from 'react'
import { useSearchParams } from 'react-router-dom'

export type PdvVisaoMapa = '2d' | '3d'

/** URL state of the POS selection screen (station, map view). */
export function usePdvSelecao() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const estacao = searchParams.get('estacao') ?? ''
  const visao: PdvVisaoMapa = searchParams.get('visao') === '3d' ? '3d' : '2d'

  const setParam = useCallback(
    (updates: Record<string, string>) => {
      startTransition(() => {
        setSearchParams(
          prev => {
            const next = new URLSearchParams(prev)
            for (const [key, value] of Object.entries(updates)) {
              if (value === '') next.delete(key)
              else next.set(key, value)
            }
            return next
          },
          { replace: true }
        )
      })
    },
    [setSearchParams]
  )

  return { estacao, visao, setParam, isPending }
}
