import { Hotel } from 'lucide-react'
import { useCarregamentoImagem } from '@/hooks/use_carregamento_imagem'

interface MarcaHotelFnrhPublicaProps {
  hotel_nome: string
  logo_src: string | null
}

export function MarcaHotelFnrhPublica({
  hotel_nome,
  logo_src,
}: MarcaHotelFnrhPublicaProps) {
  const estado = useCarregamentoImagem(logo_src)

  // Só exibe a logo depois de carregada: evita ícone de imagem quebrada.
  if (estado === 'carregada' && logo_src) {
    return (
      <img
        src={logo_src}
        alt={hotel_nome}
        data-testid="fnrh-logo-hotel"
        className="h-10 max-h-10 w-auto max-w-40 object-contain"
      />
    )
  }

  return (
    <div
      data-testid="fnrh-icone-hotel"
      aria-hidden="true"
      className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"
    >
      <Hotel className="h-5 w-5" />
    </div>
  )
}
