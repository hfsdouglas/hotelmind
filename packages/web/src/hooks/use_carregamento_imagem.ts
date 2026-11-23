import { useEffect, useState } from 'react'
import type { EstadoImagem } from '@/types/fnrh_impressao'

interface ResultadoImagem {
  src: string
  estado: Extract<EstadoImagem, 'carregada' | 'falhou'>
}

export function useCarregamentoImagem(src: string | null): EstadoImagem {
  const [resultado, setResultado] = useState<ResultadoImagem | null>(null)

  useEffect(() => {
    if (!src) return
    let cancelado = false
    const imagem = new Image()
    imagem.onload = () => {
      if (!cancelado) setResultado({ src, estado: 'carregada' })
    }
    imagem.onerror = () => {
      if (!cancelado) setResultado({ src, estado: 'falhou' })
    }
    imagem.src = src
    return () => {
      cancelado = true
    }
  }, [src])

  if (!src) return 'ausente'
  return resultado?.src === src ? resultado.estado : 'carregando'
}
