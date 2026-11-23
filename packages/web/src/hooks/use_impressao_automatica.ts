import { useEffect, useRef } from 'react'

interface UseImpressaoAutomaticaParams {
  pronto: boolean
  imprimir: () => void
}

export function useImpressaoAutomatica({
  pronto,
  imprimir,
}: UseImpressaoAutomaticaParams) {
  const disparou = useRef(false)

  useEffect(() => {
    if (!pronto || disparou.current) return
    disparou.current = true
    imprimir()
  }, [pronto, imprimir])
}
