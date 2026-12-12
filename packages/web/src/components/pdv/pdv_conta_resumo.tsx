import { Info } from 'lucide-react'
import { formatar_brl } from '@/lib/reserva_format'
import type { PdvComanda } from '@/types/pdv'

function Linha({
  rotulo,
  valor,
  apagada,
}: {
  rotulo: string
  valor: number
  apagada?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-body-md text-muted-foreground">{rotulo}</span>
      <span
        className={
          apagada
            ? 'text-body-sm tabular-nums text-muted-foreground'
            : 'text-body-md font-medium tabular-nums'
        }
      >
        {formatar_brl(valor)}
      </span>
    </div>
  )
}

/** "Conta" side panel: totals and reservation link. */
export function PdvContaResumo({ comanda }: { comanda: PdvComanda }) {
  const { conta, hospede } = comanda
  return (
    <div className="flex flex-1 flex-col justify-between gap-4 p-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-border/70 pb-3">
          <h2 className="text-headline-md">Conta</h2>
          <span className="text-body-sm text-muted-foreground">
            Resumo de consumo
          </span>
        </div>
        <div className="flex flex-col gap-2.5">
          <Linha rotulo="Subtotal dos itens" valor={conta.subtotal} />
          <Linha
            rotulo={`Taxa de serviço (${conta.taxa_servico_percentual}%)`}
            valor={conta.taxa_servico}
          />
          <Linha rotulo="Descontos" valor={conta.desconto} apagada />
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-border/70 pt-3">
          <span className="text-title-sm">Total</span>
          <output
            aria-live="polite"
            className="text-display-total font-semibold tabular-nums text-primary-text"
          >
            {formatar_brl(conta.total)}
          </output>
        </div>
      </div>
      {hospede && (
        <div className="flex items-start gap-2.5 rounded-md border border-info/30 bg-info/10 p-3.5">
          <Info
            className="mt-0.5 size-4 shrink-0 text-info"
            aria-hidden="true"
          />
          <p className="text-body-sm">
            Consumo vinculado à reserva{' '}
            <strong className="font-medium">{hospede.reserva_numero}</strong>.
          </p>
        </div>
      )}
    </div>
  )
}
