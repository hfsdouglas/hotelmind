import { Button } from '@hotelmind/ui'
import { AlertTriangle, RotateCw } from 'lucide-react'

interface PdvNfceErroCardProps {
  reenviando: boolean
  onVerHistorico: () => void
  onReenviar: () => void
}

/** Inline error shown when the NFC-e of a finalized comanda was rejected. */
export function PdvNfceErroCard({
  reenviando,
  onVerHistorico,
  onReenviar,
}: PdvNfceErroCardProps) {
  return (
    <article
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-destructive bg-card p-4"
    >
      <header className="flex items-center gap-2.5">
        <AlertTriangle className="size-4 text-destructive" aria-hidden="true" />
        <h2 className="text-title-sm text-destructive">
          Não foi possível emitir a NFC-e
        </h2>
      </header>
      <p className="text-body-md text-muted-foreground">
        Falha de comunicação com a SEFAZ. Verifique o histórico da comanda ou
        tente reenviar.
      </p>
      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="shadow-none"
          onClick={onVerHistorico}
        >
          Ver histórico
        </Button>
        <Button
          type="button"
          size="sm"
          className="gap-2 hover:bg-primary-deep"
          disabled={reenviando}
          onClick={onReenviar}
        >
          <RotateCw className="size-3.5" aria-hidden="true" />
          {reenviando ? 'Reenviando...' : 'Reenviar'}
        </Button>
      </div>
    </article>
  )
}
