import { Badge, Button, type Column } from '@hotelmind/ui'
import { Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import { PDV_QUERY_KEY } from '@/hooks/use_pdv_estacoes'
import { formatar_brl } from '@/lib/reserva_format'
import { listComandas } from '@/mocks/pdv/http-list-comandas'
import type { PdvComanda } from '@/types/pdv'
import { formatar_data_hora } from '@/util/pdv_conta'
import { PDV_PILL } from '@/util/pdv_estilos'
import { COMANDA_STATUS_LABEL } from '@/util/pdv_labels'
import type { ComandaStatusFiltro } from './comandas_filtros'

interface ComandasTableProps {
  pagina: number
  limite: number
  busca: string
  data_inicio: string
  data_fim: string
  status: ComandaStatusFiltro
  ordenar_por: string
  direcao: 'asc' | 'desc'
  isPending: boolean
  onPageChange: (pagina: number) => void
  onLimitChange: (limite: number) => void
  onSort: (campo: string) => void
}

function vazio() {
  return <span className="text-muted-foreground">—</span>
}

const columns: Column<PdvComanda>[] = [
  { key: 'numero', header: 'Comanda', sortable: true },
  { key: 'estacao_descricao', header: 'Estação' },
  {
    key: 'mesa_identificacao',
    header: 'Mesa',
    sortable: true,
    render: row => row.mesa_identificacao ?? vazio(),
  },
  {
    key: 'hospede',
    header: 'Hóspede',
    render: row =>
      row.hospede
        ? `${row.hospede.nome} · Quarto ${row.hospede.quarto}`
        : vazio(),
  },
  {
    key: 'aberta_em',
    header: 'Abertura',
    sortable: true,
    render: row => formatar_data_hora(row.aberta_em),
  },
  { key: 'operador', header: 'Usuário', render: row => row.operador.nome },
  {
    key: 'total',
    header: 'Total',
    sortable: true,
    render: row => (
      <span className="tabular-nums">{formatar_brl(row.conta.total)}</span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    render: row => (
      <Badge variant="secondary" className={PDV_PILL}>
        {COMANDA_STATUS_LABEL[row.status]}
      </Badge>
    ),
  },
  {
    key: 'acoes',
    header: '',
    render: row => (
      <div className="flex items-center justify-end gap-1">
        <Button variant="ghost" size="icon" asChild>
          <Link
            to={`/pdv/comandas/${row.id}`}
            aria-label={`Abrir comanda ${row.numero}`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    ),
  },
]

export function ComandasTable({
  pagina,
  limite,
  busca,
  data_inicio,
  data_fim,
  status,
  ordenar_por,
  direcao,
  isPending,
  onPageChange,
  onLimitChange,
  onSort,
}: ComandasTableProps) {
  const params = {
    pagina,
    limite,
    busca,
    data_inicio,
    data_fim,
    status,
    ordenar_por,
    direcao,
  }

  return (
    <PagedDataTable
      columns={columns}
      queryKey={[PDV_QUERY_KEY, 'comandas', params]}
      queryFn={() => listComandas(params)}
      label="Resultados de comandas"
      errorMessage="Não foi possível carregar as comandas."
      emptyMessage="Nenhuma comanda encontrada."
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
