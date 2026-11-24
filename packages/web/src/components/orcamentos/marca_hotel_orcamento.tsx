import { Hotel } from 'lucide-react'
import { useCarregamentoImagem } from '@/hooks/use_carregamento_imagem'

type VarianteMarca = 'cabecalho' | 'rodape'

interface MarcaHotelOrcamentoProps {
  logoSrc: string | null
  nomeHotel: string
  variante: VarianteMarca
}

const CLASSES_IMAGEM: Record<VarianteMarca, string> = {
  cabecalho: 'h-9 max-w-28 object-contain',
  rodape: 'h-10 max-w-32 object-contain',
}

const CLASSES_ICONE: Record<VarianteMarca, string> = {
  cabecalho: 'h-9 w-9',
  rodape: 'h-10 w-10 shrink-0',
}

export function MarcaHotelOrcamento({
  logoSrc,
  nomeHotel,
  variante,
}: MarcaHotelOrcamentoProps) {
  const logo = logoSrc?.trim() ? logoSrc.trim() : null
  const estado = useCarregamentoImagem(logo)

  if (logo && estado !== 'falhou') {
    return (
      <img src={logo} alt={nomeHotel} className={CLASSES_IMAGEM[variante]} />
    )
  }

  return (
    <div
      data-testid="marca-hotel-icone-padrao"
      className={`flex items-center justify-center rounded-lg bg-primary/10 text-primary ${CLASSES_ICONE[variante]}`}
    >
      <Hotel className="h-5 w-5" />
    </div>
  )
}
