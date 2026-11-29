import type { StationSummary } from '@hotelmind/contracts'
import { Badge, Button, type Column } from '@hotelmind/ui'
import { Pencil, Power, PowerOff, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { stationsService } from '@/api/stations.service'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import { STATIONS_QUERY_KEY } from '@/hooks/use_stations'

export interface StationsTableProps {
  pagina: number
  limite: number
  busca: string
  ordenar_por: string
  direcao: 'asc' | 'desc'
  isPending: boolean
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  onSort: (field: string) => void
  onToggleActive: (station: StationSummary) => void
  onDelete: (station: StationSummary) => void
}

export function StationsTable({
  pagina,
  limite,
  busca,
  ordenar_por,
  direcao,
  isPending,
  onPageChange,
  onLimitChange,
  onSort,
  onToggleActive,
  onDelete,
}: StationsTableProps) {
  const columns: Column<StationSummary>[] = [
    { key: 'descricao', header: 'Descrição', sortable: true },
    {
      key: 'total_mesas',
      header: 'Mesas',
      render: row => String(row.total_mesas),
    },
    {
      key: 'ativa',
      header: 'Status',
      render: row =>
        row.ativa ? (
          <Badge variant="success">Ativa</Badge>
        ) : (
          <Badge variant="secondary">Inativa</Badge>
        ),
    },
    {
      key: 'acoes',
      header: '',
      render: row => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link
              to={`/configuracoes/estacoes/${row.id}/editar`}
              aria-label={`Editar ${row.descricao}`}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${row.ativa ? 'Desativar' : 'Ativar'} ${row.descricao}`}
            onClick={() => onToggleActive(row)}
          >
            {row.ativa ? (
              <PowerOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Power className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Excluir ${row.descricao}`}
            onClick={() => onDelete(row)}
          >
            <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <PagedDataTable
      columns={columns}
      queryKey={[
        STATIONS_QUERY_KEY,
        'list',
        { pagina, limite, busca, ordenar_por, direcao },
      ]}
      queryFn={() =>
        stationsService.list({
          pagina,
          limite,
          busca: busca || undefined,
          ordenar_por:
            ordenar_por === 'descricao' || ordenar_por === 'created_at'
              ? ordenar_por
              : undefined,
          direcao,
        })
      }
      label="Resultados de estações"
      errorMessage="Não foi possível carregar as estações."
      emptyMessage="Nenhuma estação cadastrada."
      isPending={isPending}
      pagina={pagina}
      limite={limite}
      onPageChange={onPageChange}
      onLimitChange={onLimitChange}
      ordenar_por={ordenar_por}
      direcao={direcao}
      onSort={onSort}
      row_count={limite}
    />
  )
}
