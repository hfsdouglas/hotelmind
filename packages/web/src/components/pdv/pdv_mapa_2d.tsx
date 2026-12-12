import { cn } from '@hotelmind/ui'
import type { PdvMesa } from '@/types/pdv'
import { MESA_STATUS_LABEL } from '@/util/pdv_labels'

interface PdvMapa2dProps {
  mesas: PdvMesa[]
  onSelect: (mesa: PdvMesa) => void
  /** Identifications not matching the table search are dimmed. */
  destacadas?: Set<string> | null
}

/** 2D selection: compact square cards, `Livre` neutral / `Ocupada` primary. */
export function PdvMapa2d({ mesas, onSelect, destacadas }: PdvMapa2dProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,88px))] gap-2">
      {mesas.map(mesa => {
        const ocupada = mesa.status === 'ocupada'
        const apagada = destacadas ? !destacadas.has(mesa.identificacao) : false
        return (
          <button
            key={mesa.id}
            type="button"
            aria-label={`Mesa ${mesa.identificacao}, ${MESA_STATUS_LABEL[mesa.status]}`}
            onClick={() => onSelect(mesa)}
            className={cn(
              'flex aspect-square flex-col items-center justify-center gap-0.5 rounded-md border p-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              ocupada
                ? 'border-primary bg-primary text-primary-foreground hover:bg-primary-deep'
                : 'border-border bg-card text-foreground hover:bg-accent',
              apagada && 'opacity-30'
            )}
          >
            <span className="text-xs font-semibold">{mesa.identificacao}</span>
            <span
              className={cn(
                'text-[10px]',
                ocupada ? 'text-primary-foreground/85' : 'text-muted-foreground'
              )}
            >
              {MESA_STATUS_LABEL[mesa.status]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
