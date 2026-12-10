import type { Hospede } from '@hotelmind/contracts'
import { Button, type Column } from '@hotelmind/ui'
import { Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { hospedesService } from '@/api/hospedes.service'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import { HOSPEDES_QUERY_KEY } from '@/hooks/use_hospedes'
import {
  DOCUMENT_TYPE_OPTIONS,
  format_document,
} from '@/schemas/hospedes/hospede_schema'

export interface HospedesTableProps {
  pagina: number
  limite: number
  busca: string
  ordenar_por: string
  direcao: 'asc' | 'desc'
  isPending: boolean
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  onSort: (field: string) => void
  onDelete: (hospede: Hospede) => void
}

function empty_cell() {
  return <span className="text-muted-foreground">—</span>
}

function document_label(hospede: Hospede) {
  const type = DOCUMENT_TYPE_OPTIONS.find(
    o => o.value === hospede.tipo_documento
  )
  const number = format_document(
    hospede.tipo_documento,
    hospede.numero_documento
  )
  if (!number) return empty_cell()
  return (
    <span>
      {type && <span className="text-muted-foreground mr-1">{type.label}</span>}
      {number}
    </span>
  )
}

export function HospedesTable({
  pagina,
  limite,
  busca,
  ordenar_por,
  direcao,
  isPending,
  onPageChange,
  onLimitChange,
  onSort,
  onDelete,
}: HospedesTableProps) {
  const columns: Column<Hospede>[] = [
    { key: 'nome_completo', header: 'Nome', sortable: true },
    {
      key: 'numero_documento',
      header: 'Documento',
      sortable: true,
      render: document_label,
    },
    {
      key: 'telefone',
      header: 'Telefone',
      render: row => row.telefone || empty_cell(),
    },
    {
      key: 'email',
      header: 'E-mail',
      render: row => row.email || empty_cell(),
    },
    {
      key: 'acoes',
      header: '',
      render: row => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link
              to={`/recepcao/hospedes/${row.id}/editar`}
              aria-label={`Editar ${row.nome_completo}`}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Excluir ${row.nome_completo}`}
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
        HOSPEDES_QUERY_KEY,
        'list',
        { pagina, limite, busca, ordenar_por, direcao },
      ]}
      queryFn={() =>
        hospedesService.list({
          pagina,
          limite,
          busca: busca || undefined,
          ordenar_por: ordenar_por || undefined,
          direcao,
        })
      }
      label="Resultados de hóspedes"
      errorMessage="Não foi possível carregar os hóspedes."
      emptyMessage="Nenhum hóspede cadastrado."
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
