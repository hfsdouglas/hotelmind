import { Button } from '@hotelmind/ui'
import { Printer, Receipt, X } from 'lucide-react'
import type { PdvComanda, PdvTipoImpressao } from '@/types/pdv'
import { PdvCupomCozinha } from './pdv_cupom_cozinha'
import { PdvCupomExtrato } from './pdv_cupom_extrato'
import { PdvCupomNfce } from './pdv_cupom_nfce'

const TITULO: Record<PdvTipoImpressao, string> = {
  extrato: 'Extrato',
  cozinha: 'Cozinha',
  nfce: 'NFC-e',
}

const ROTULO_IMPRIMIR: Record<PdvTipoImpressao, string> = {
  extrato: 'Imprimir extrato',
  cozinha: 'Imprimir via cozinha',
  nfce: 'Imprimir NFC-e',
}

interface PdvExtratoPainelProps {
  comanda: PdvComanda
  tipo: PdvTipoImpressao
  imprimindo: boolean
  onImprimir: () => void
  onFechar: () => void
}

/** Side panel that swaps "Conta" for a thermal-receipt preview. */
export function PdvExtratoPainel({
  comanda,
  tipo,
  imprimindo,
  onImprimir,
  onFechar,
}: PdvExtratoPainelProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-4 p-4">
      <div className="flex min-h-0 flex-col gap-3">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Receipt
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <h2 className="text-headline-md">{TITULO[tipo]}</h2>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar extrato e voltar para totais"
            className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="scrollbar-none min-h-0 overflow-y-auto">
          {tipo === 'extrato' && <PdvCupomExtrato comanda={comanda} />}
          {tipo === 'cozinha' && <PdvCupomCozinha comanda={comanda} />}
          {tipo === 'nfce' && <PdvCupomNfce comanda={comanda} />}
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        className="w-full gap-2 hover:bg-primary-deep"
        disabled={imprimindo}
        onClick={onImprimir}
      >
        <Printer className="size-3.5" aria-hidden="true" />
        {imprimindo ? 'Enviando...' : ROTULO_IMPRIMIR[tipo]}
      </Button>
    </div>
  )
}
