import {
  DatePicker,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import type { PdvComandaStatus } from '@/types/pdv'
import { COMANDA_STATUS_LABEL } from '@/util/pdv_labels'

export type ComandaStatusFiltro = PdvComandaStatus | 'todas'

interface ComandasFiltrosProps {
  data_inicio: string
  data_fim: string
  status: ComandaStatusFiltro
  onDataInicioChange: (data: string) => void
  onDataFimChange: (data: string) => void
  onStatusChange: (status: string) => void
}

export function ComandasFiltros({
  data_inicio,
  data_fim,
  status,
  onDataInicioChange,
  onDataFimChange,
  onStatusChange,
}: ComandasFiltrosProps) {
  return (
    <>
      <div className="relative">
        <Label
          htmlFor="comandas-data-inicio"
          className="absolute -top-4 left-0 text-xs text-muted-foreground"
        >
          Abertura de
        </Label>
        <DatePicker
          id="comandas-data-inicio"
          className="w-36"
          value={data_inicio}
          onChange={onDataInicioChange}
        />
      </div>
      <div className="relative">
        <Label
          htmlFor="comandas-data-fim"
          className="absolute -top-4 left-0 text-xs text-muted-foreground"
        >
          Abertura até
        </Label>
        <DatePicker
          id="comandas-data-fim"
          className="w-36"
          value={data_fim}
          onChange={onDataFimChange}
        />
      </div>
      <div className="relative">
        <Label
          htmlFor="comandas-status"
          className="absolute -top-4 left-0 text-xs text-muted-foreground"
        >
          Status
        </Label>
        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger id="comandas-status" className="h-9 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(COMANDA_STATUS_LABEL).map(([valor, rotulo]) => (
              <SelectItem key={valor} value={valor}>
                {rotulo}
              </SelectItem>
            ))}
            <SelectItem value="todas">Todas</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </>
  )
}
