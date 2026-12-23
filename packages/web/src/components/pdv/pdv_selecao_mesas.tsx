import {
  Input,
  Label,
  normalizeSearchTerm,
  SegmentedButton,
} from '@hotelmind/ui'
import { Box, LayoutGrid, Search } from 'lucide-react'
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
  onVisaoChange: (visao: PdvVisaoMapa) => void
  onBuscaChange: (busca: string) => void
  onSelectMesa: (mesa: PdvMesa) => void
}

export function PdvSelecaoMesas({
  estacao,
  carregando,
  visao,
  busca,
  onVisaoChange,
  onBuscaChange,
  onSelectMesa,
}: PdvSelecaoMesasProps) {
  const mesas_filtradas = useMemo(() => {
    const mesas = estacao?.mesas ?? []
    const termo = normalizeSearchTerm(busca)
    if (!termo) return mesas
    return mesas.filter(m =>
      normalizeSearchTerm(m.identificacao).includes(termo)
    )
  }, [busca, estacao])

  function render_mapa() {
    if (carregando || !estacao) return <PdvMapaSkeleton />

    if (estacao.mesas.length === 0) {
      return (
        <p className="rounded-md border border-dashed p-8 text-center text-body-md text-muted-foreground">
          Esta estação não possui mesas. Selecione um hóspede para abrir uma
          comanda.
        </p>
      )
    }

    if (mesas_filtradas.length === 0) {
      return (
        <p className="rounded-md border border-dashed p-8 text-center text-body-md text-muted-foreground">
          Nenhuma mesa encontrada.
        </p>
      )
    }

    if (visao === '3d') {
      return <PdvMapa3d mesas={mesas_filtradas} onSelect={onSelectMesa} />
    }

    return <PdvMapa2d mesas={mesas_filtradas} onSelect={onSelectMesa} />
  }

  const tem_mapa = !carregando && Boolean(estacao?.mesas.length)

  return (
    <section
      aria-label="Seleção de mesa"
      className="flex flex-col gap-4 rounded-md border border-border/70 bg-card p-4 shadow-sm lg:min-h-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <h2 className="text-headline-md">Mesas</h2>
          {estacao && (
            <span className="text-body-sm tabular-nums text-muted-foreground">
              {estacao.mesas.length}{' '}
              {estacao.mesas.length === 1 ? 'mesa' : 'mesas'}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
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
          <SegmentedButton<PdvVisaoMapa>
            aria-label="Visualização do mapa"
            size="sm"
            variant="primary"
            className="w-auto border border-border"
            value={visao}
            onValueChange={onVisaoChange}
            options={[
              {
                value: '2d',
                label: '2D',
                icon: <LayoutGrid className="size-4" />,
              },
              { value: '3d', label: '3D', icon: <Box className="size-4" /> },
            ]}
          />
        </div>
      </div>
      <div className="scrollbar-none -m-0.5 flex flex-col gap-4 p-0.5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        {render_mapa()}
      </div>
      {tem_mapa && (
        <footer className="border-t border-border pt-3">
          <PdvMapaLegenda
            grande={visao === '3d'}
            legenda={
              visao === '3d'
                ? 'Visualização 3D. Para lançar, clique na mesa.'
                : 'Clique na mesa para abrir a comanda'
            }
          />
        </footer>
      )}
    </section>
  )
}
