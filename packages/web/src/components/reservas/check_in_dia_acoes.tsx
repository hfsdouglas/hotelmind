import type { Reserva } from '@hotelmind/contracts'
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@hotelmind/ui'
import { BellRing, FileText, Printer } from 'lucide-react'
import { tem_fichas_pendentes } from '@/lib/check_in_dia'

interface CheckInDiaAcoesProps {
  reserva: Reserva
  onCheckIn: (reserva: Reserva) => void
  onImprimir: (reserva: Reserva) => void
  onPreencher: (reserva: Reserva) => void
}

interface AcaoIconeProps {
  rotulo: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}

function AcaoIcone({ rotulo, disabled, onClick, children }: AcaoIconeProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            aria-label={rotulo}
            disabled={disabled}
            onClick={onClick}
          >
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{rotulo}</TooltipContent>
    </Tooltip>
  )
}

export function CheckInDiaAcoes({
  reserva,
  onCheckIn,
  onImprimir,
  onPreencher,
}: CheckInDiaAcoesProps) {
  const ja_realizado = reserva.status === 'check_in'
  return (
    <TooltipProvider>
      <div className="flex items-center justify-end gap-1">
        <AcaoIcone
          rotulo={ja_realizado ? 'Check-in já realizado' : 'Check-in'}
          disabled={ja_realizado}
          onClick={() => onCheckIn(reserva)}
        >
          <BellRing className="h-4 w-4" />
        </AcaoIcone>
        <AcaoIcone
          rotulo="Imprimir fichas"
          disabled={reserva.total_hospedes === 0}
          onClick={() => onImprimir(reserva)}
        >
          <Printer className="h-4 w-4" />
        </AcaoIcone>
        <AcaoIcone
          rotulo="Preencher fichas"
          disabled={!tem_fichas_pendentes(reserva)}
          onClick={() => onPreencher(reserva)}
        >
          <FileText className="h-4 w-4" />
        </AcaoIcone>
      </div>
    </TooltipProvider>
  )
}
