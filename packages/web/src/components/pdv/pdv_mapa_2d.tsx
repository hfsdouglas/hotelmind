import { cn } from '@hotelmind/ui'
import {
  BedDouble,
  Clock,
  ConciergeBell,
  type LucideIcon,
  User,
} from 'lucide-react'
import type { PdvMesa } from '@/types/pdv'
import { formatar_hora } from '@/util/pdv_conta'
import { MESA_STATUS_LABEL } from '@/util/pdv_labels'

interface PdvMapa2dProps {
  mesas: PdvMesa[]
  onSelect: (mesa: PdvMesa) => void
}

/** Seleção 2D: um card por mesa; a ocupada mostra os dados do atendimento. */
export function PdvMapa2d({ mesas, onSelect }: PdvMapa2dProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      {mesas.map(mesa => {
        const ocupada = mesa.status === 'ocupada'
        const atendimento = mesa.atendimento
        return (
          <button
            key={mesa.id}
            type="button"
            onClick={() => onSelect(mesa)}
            className={cn(
              'flex min-h-36 min-w-0 flex-col items-stretch justify-start gap-2 rounded-md border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              ocupada
                ? 'border-status-occupied-border bg-status-occupied/10 text-foreground hover:bg-status-occupied/20'
                : 'border-border bg-card text-foreground hover:bg-accent'
            )}
          >
            <span className="flex flex-col">
              <span className="truncate text-xl font-bold leading-tight">
                <span className="sr-only">Mesa </span>
                {mesa.identificacao}
              </span>
              <span className="text-body-sm text-muted-foreground">
                {MESA_STATUS_LABEL[mesa.status]}
              </span>
            </span>
            {atendimento && (
              <span className="flex flex-col gap-1 text-body-sm">
                <MesaDado icon={BedDouble} label="Quarto">
                  {atendimento.quarto
                    ? `Quarto ${atendimento.quarto}`
                    : 'Sem quarto'}
                </MesaDado>
                <MesaDado icon={User} label="Hóspede">
                  {atendimento.hospede_nome ?? 'Sem hóspede'}
                </MesaDado>
                <MesaDado icon={Clock} label="Aberta às">
                  {formatar_hora(atendimento.aberta_em)}
                </MesaDado>
                <MesaDado icon={ConciergeBell} label="Usuário">
                  {atendimento.usuario_nome}
                </MesaDado>
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

interface MesaDadoProps {
  icon: LucideIcon
  label: string
  children: string
}

function MesaDado({ icon: Icon, label, children }: MesaDadoProps) {
  return (
    <span
      className="flex min-w-0 items-center gap-1.5"
      title={`${label}: ${children}`}
    >
      <Icon
        className="size-3.5 shrink-0 text-status-occupied"
        aria-hidden="true"
      />
      <span className="sr-only">{label}: </span>
      <span className="truncate">{children}</span>
    </span>
  )
}
