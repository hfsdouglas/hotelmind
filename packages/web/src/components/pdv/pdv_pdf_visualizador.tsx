import { useEffect, useState } from 'react'

interface PdvPdfVisualizadorProps {
  arquivo_base64: string
  titulo: string
}

/** Exibe o PDF no visualizador do navegador, que já imprime e baixa. */
export function PdvPdfVisualizador({
  arquivo_base64,
  titulo,
}: PdvPdfVisualizadorProps) {
  const [url, set_url] = useState<string>()

  useEffect(() => {
    const bytes = Uint8Array.from(atob(arquivo_base64), c => c.charCodeAt(0))
    const arquivo = new Blob([bytes], { type: 'application/pdf' })
    const nova_url = URL.createObjectURL(arquivo)
    set_url(nova_url)
    return () => URL.revokeObjectURL(nova_url)
  }, [arquivo_base64])

  if (!url) return null

  return (
    <iframe
      src={url}
      title={titulo}
      className="min-h-0 w-full flex-1 rounded-md border border-border"
    />
  )
}
