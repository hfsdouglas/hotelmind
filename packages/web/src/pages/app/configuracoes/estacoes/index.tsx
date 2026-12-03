import type { StationSummary } from '@hotelmind/contracts'
import { Button, ListPageLayout, SearchBar } from '@hotelmind/ui'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { DeleteStationDialog } from '@/components/stations/delete_station_dialog'
import { StationsTable } from '@/components/stations/stations_table'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'
import {
  api_error_message,
  useActivateStation,
  useDeactivateStation,
} from '@/hooks/use_stations'

export function StationsPage() {
  usePageTitle('Estações')
  const {
    pagina,
    limite,
    busca,
    ordenar_por,
    direcao,
    setParam,
    setPagina,
    toggleSort,
    isPending,
  } = usePaginacao({ limite: 50 })
  const [station_to_delete, set_station_to_delete] =
    useState<StationSummary | null>(null)
  const activate = useActivateStation()
  const deactivate = useDeactivateStation()

  function toggle_active(station: StationSummary) {
    const mutation = station.ativa ? deactivate : activate
    mutation.mutate(station.id, {
      onSuccess: () =>
        toast.success(
          station.ativa ? 'Estação desativada.' : 'Estação ativada.'
        ),
      onError: error =>
        toast.error(api_error_message(error, 'Erro ao alterar a estação.')),
    })
  }

  return (
    <ListPageLayout
      title="Estações"
      action={
        <Button asChild>
          <Link to="/configuracoes/estacoes/novo">
            <Plus className="h-4 w-4 mr-2" />
            Nova estação
          </Link>
        </Button>
      }
      searchBar={
        <SearchBar
          value={busca}
          onSearch={v => setParam('busca', v)}
          placeholder="Pesquisar por descrição..."
        />
      }
    >
      <StationsTable
        pagina={pagina}
        limite={limite}
        busca={busca}
        ordenar_por={ordenar_por}
        direcao={direcao}
        isPending={isPending}
        onPageChange={setPagina}
        onLimitChange={v => setParam('limite', v)}
        onSort={toggleSort}
        onToggleActive={toggle_active}
        onDelete={set_station_to_delete}
      />
      {station_to_delete && (
        <DeleteStationDialog
          station={station_to_delete}
          onClose={() => set_station_to_delete(null)}
        />
      )}
    </ListPageLayout>
  )
}
