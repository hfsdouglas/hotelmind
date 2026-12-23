import { cn } from '@hotelmind/ui'
import { BedDouble } from 'lucide-react'
import type { PdvHospede } from '@/types/pdv'
import { PdvHospedeSituacaoBadge } from './pdv_hospede_situacao_badge'

interface PdvHospedeListaProps {
  hospedes: PdvHospede[]
  selecionadoId: string | null
  onSelect: (hospede: PdvHospede) => void
  /** `cartoes`: result cards (selection screen); `compacta`: rows inside a modal. */
  variante: 'cartoes' | 'compacta'
  label: string
}

export function PdvHospedeLista({
  hospedes,
  selecionadoId,
  onSelect,
  variante,
  label,
}: PdvHospedeListaProps) {
  if (hospedes.length === 0) {
    return (
      <p className="rounded-md border border-dashed p-4 text-center text-body-sm text-muted-foreground">
        Nenhum hóspede encontrado.
      </p>
    )
  }

  if (variante === 'compacta') {
    return (
      <ul
        aria-label={label}
        className="divide-y divide-border rounded-md border border-border bg-card"
      >
        {hospedes.map(hospede => (
          <li key={hospede.id}>
            <button
              type="button"
              aria-pressed={hospede.id === selecionadoId}
              onClick={() => onSelect(hospede)}
              className={cn(
                'flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-table-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                hospede.id === selecionadoId && 'bg-table-row-selected'
              )}
            >
              <span className="text-label-lg">{hospede.nome}</span>
              <span className="text-body-sm text-muted-foreground">
                Quarto {hospede.quarto}
              </span>
            </button>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul aria-label={label} className="flex flex-col gap-2.5">
      {hospedes.map(hospede => {
        const selecionado = hospede.id === selecionadoId
        return (
          <li key={hospede.id}>
            <button
              type="button"
              aria-pressed={selecionado}
              onClick={() => onSelect(hospede)}
              className={cn(
                'flex min-h-14 w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selecionado
                  ? 'border-2 border-primary bg-table-row-selected'
                  : 'border border-border bg-surface-tile hover:bg-table-row-hover'
              )}
            >
              <span className="flex min-w-0 flex-col gap-1">
                <span className="flex items-center gap-2.5">
                  <span className="truncate text-title-sm">{hospede.nome}</span>
                  <span className="text-body-sm tabular-nums text-muted-foreground">
                    {hospede.reserva_numero}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-muted-foreground">
                  <BedDouble className="size-3.5" aria-hidden="true" />
                  <span className="text-body-sm">
                    Quarto {hospede.quarto} · {hospede.categoria_quarto}
                  </span>
                </span>
              </span>
              <PdvHospedeSituacaoBadge situacao={hospede.situacao} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
