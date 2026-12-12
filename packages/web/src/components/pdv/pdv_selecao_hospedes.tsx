import { Input, Label } from '@hotelmind/ui'
import { Search } from 'lucide-react'
import type { PdvHospede } from '@/types/pdv'
import { PdvHospedeLista } from './pdv_hospede_lista'

interface PdvSelecaoHospedesProps {
  hospedes: PdvHospede[]
  carregando: boolean
  busca: string
  selecionadoId: string | null
  onBuscaChange: (busca: string) => void
  onSelect: (hospede: PdvHospede) => void
}

export function PdvSelecaoHospedes({
  hospedes,
  carregando,
  busca,
  selecionadoId,
  onBuscaChange,
  onSelect,
}: PdvSelecaoHospedesProps) {
  return (
    <div className="flex flex-1 flex-col items-center overflow-y-auto p-4 xl:p-6">
      <section
        aria-label="Seleção de hóspede"
        className="flex w-full max-w-[640px] flex-col gap-4 rounded-md border border-border/70 bg-card p-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-headline-md">Selecionar hóspede</h2>
          <span className="text-body-sm tabular-nums text-muted-foreground">
            {hospedes.length}{' '}
            {hospedes.length === 1 ? 'resultado' : 'resultados'}
          </span>
        </div>
        <div className="relative flex items-center">
          <Label htmlFor="pdv-hospede-pesquisa" className="sr-only">
            Buscar hóspede, quarto ou nº da reserva
          </Label>
          <Search
            className="pointer-events-none absolute left-3.5 size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="pdv-hospede-pesquisa"
            type="search"
            autoFocus
            className="h-9 pl-9 pr-3 text-xs"
            placeholder="Buscar hóspede, quarto ou nº da reserva"
            value={busca}
            onChange={event => onBuscaChange(event.target.value)}
          />
        </div>
        <div aria-busy={carregando}>
          <PdvHospedeLista
            variante="cartoes"
            label="Hóspedes encontrados"
            hospedes={hospedes}
            selecionadoId={selecionadoId}
            onSelect={onSelect}
          />
        </div>
      </section>
    </div>
  )
}
