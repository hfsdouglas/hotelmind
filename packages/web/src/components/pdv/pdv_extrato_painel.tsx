import { Skeleton } from '@hotelmind/ui'
import { Receipt, X } from 'lucide-react'
import { pdv_error_message, usePdvImpressao } from '@/hooks/use_pdv_comanda'
import type { PdvTipoImpressao } from '@/types/pdv'
import { PdvPdfVisualizador } from './pdv_pdf_visualizador'

const TITULO: Record<PdvTipoImpressao, string> = {
  extrato: 'Extrato',
  cozinha: 'Cozinha',
  nfce: 'NFC-e',
}

interface PdvExtratoPainelProps {
  comanda_id: string
  tipo: PdvTipoImpressao
  onFechar: () => void
}

/** Painel lateral que troca a "Conta" pelo PDF de impressão. */
export function PdvExtratoPainel({
  comanda_id,
  tipo,
  onFechar,
}: PdvExtratoPainelProps) {
  const impressao = usePdvImpressao(comanda_id, tipo)

  function render_arquivo() {
    if (impressao.isPending) return <Skeleton className="flex-1" />

    if (impressao.isError) {
      return (
        <p role="alert" className="text-body-sm text-destructive">
          {pdv_error_message(impressao.error, 'Erro ao gerar o PDF.')}
        </p>
      )
    }

    return (
      <PdvPdfVisualizador
        arquivo_base64={impressao.data.arquivo_base64}
        titulo={`PDF: ${TITULO[tipo]}`}
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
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
      {render_arquivo()}
    </div>
  )
}
