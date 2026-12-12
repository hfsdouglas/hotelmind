import { Input, Label, normalizeSearchTerm } from '@hotelmind/ui'
import { Search } from 'lucide-react'
import { useMemo } from 'react'
import type { PdvVisaoMapa } from '@/hooks/use_pdv_selecao'
import type { PdvEstacao, PdvMesa } from '@/types/pdv'
import { PdvMapa2d } from './pdv_mapa_2d'
import { PdvMapa3d } from './pdv_mapa_3d'
import { PdvMapaLegenda } from './pdv_mapa_legenda'
import { PdvMapaSkeleton } from './pdv_mapa_skeleton'

interface PdvSelecaoMesasProps {
  estacao: PdvEstacao | undefined
  carregando: boolean
  visao: PdvVisaoMapa
  busca: string
  onBuscaChange: (busca: string) => void
  onSelectMesa: (mesa: PdvMesa) => void
}

export function PdvSelecaoMesas({
  estacao,
  carregando,
  visao,
  busca,
  onBuscaChange,
  onSelectMesa,
}: PdvSelecaoMesasProps) {
  const destacadas = useMemo(() => {
    const termo = normalizeSearchTerm(busca)
    if (!termo || !estacao) return null
    return new Set(
      estacao.mesas
        .filter(m => normalizeSearchTerm(m.identificacao).includes(termo))
        .map(m => m.identificacao)
    )
  }, [busca, estacao])

  if (carregando || !estacao) {
    return (
      <div className="flex flex-1 flex-col gap-4 overflow-auto p-4 xl:p-6">
        <PdvMapaSkeleton />
      </div>
    )
  }

  const toolbar = (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className="text-label-sm">
          {estacao.mapa_descricao} · {estacao.mapa_colunas}×
          {estacao.mapa_linhas}
        </span>
        <span className="text-body-sm tabular-nums">
          · {estacao.mesas.length} mesas
        </span>
      </div>
      <div className="relative flex w-[200px] items-center">
        <Label htmlFor="pdv-mesa-busca" className="sr-only">
          Buscar mesa
        </Label>
        <Search
          className="pointer-events-none absolute left-3 size-3.5 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id="pdv-mesa-busca"
          type="search"
          className="h-9 pl-9 text-body-md"
          placeholder="Buscar mesa"
          value={busca}
          onChange={event => onBuscaChange(event.target.value)}
        />
      </div>
    </div>
  )

  if (estacao.mesas.length === 0) {
    return (
      <div className="flex flex-1 flex-col gap-4 overflow-auto p-4 xl:p-6">
        <p className="rounded-md border border-dashed p-8 text-center text-body-md text-muted-foreground">
          Esta estação não possui mesas. Use o modo Quarto / Hóspede para abrir
          uma comanda.
        </p>
      </div>
    )
  }

  if (visao === '3d') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden p-4 xl:p-6">
        <PdvMapa3d
          mesas={estacao.mesas}
          onSelect={onSelectMesa}
          destacadas={destacadas}
        />
        <PdvMapaLegenda
          grande
          legenda="Visualização 3D. Para lançar, clique na mesa."
        />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4 overflow-auto p-4 xl:p-6">
      {toolbar}
      <PdvMapa2d
        mesas={estacao.mesas}
        onSelect={onSelectMesa}
        destacadas={destacadas}
      />
      <PdvMapaLegenda legenda="Clique na mesa para abrir a comanda" />
    </div>
  )
}
