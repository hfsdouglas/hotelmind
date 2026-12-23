import type { Produto } from '@hotelmind/contracts'
import { Badge, Button, type Column } from '@hotelmind/ui'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import { useCategoriasProdutos } from '@/hooks/use_categorias_produtos'
import { PRODUTOS_QUERY_KEY } from '@/hooks/use_produtos'
import { useUnidades } from '@/hooks/use_unidades'
import { formatar_brl } from '@/lib/reserva_format'
import { listProdutos } from '@/mocks/produtos/http-list-produtos'

interface ProdutosTableProps {
  pagina: number
  limite: number
  busca: string
  ordenar_por: string
  direcao: 'asc' | 'desc'
  isPending: boolean
  onPageChange: (pagina: number) => void
  onLimitChange: (limite: number) => void
  onSort: (campo: string) => void
}

const colunas_fixas: Column<Produto>[] = [
  { key: 'sku', header: 'SKU', sortable: true },
  { key: 'nome', header: 'Nome', sortable: true },
  {
    key: 'custo',
    header: 'Valor de compra',
    render: row => (
      <span className="tabular-nums">{formatar_brl(row.custo)}</span>
    ),
  },
  {
    key: 'frete',
    header: 'Frete',
    render: row => (
      <span className="tabular-nums">{formatar_brl(row.frete)}</span>
    ),
  },
  {
    key: 'custo_final',
    header: 'Custo final',
    sortable: true,
    render: row => (
      <span className="tabular-nums">{formatar_brl(row.custo_final)}</span>
    ),
  },
  {
    key: 'ativo',
    header: 'Status',
    render: row => (
      <Badge variant={row.ativo ? 'secondary' : 'outline'}>
        {row.ativo ? 'Ativo' : 'Inativo'}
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
            to={`/aeb/produtos/${row.id}/editar`}
            aria-label={`Editar ${row.nome}`}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    ),
  },
]

export function ProdutosTable({
  pagina,
  limite,
  busca,
  ordenar_por,
  direcao,
  isPending,
  onPageChange,
  onLimitChange,
  onSort,
}: ProdutosTableProps) {
  const params = { pagina, limite, busca, ordenar_por, direcao }
  const { data: categorias } = useCategoriasProdutos()
  const { data: unidades } = useUnidades()

  // categoria e unidade entram depois do nome, com o texto do cadastro
  const columns: Column<Produto>[] = [
    ...colunas_fixas.slice(0, 2),
    {
      key: 'categoria_id',
      header: 'Categoria',
      render: row =>
        categorias?.data.find(c => c.id === row.categoria_id)?.nome ?? '—',
    },
    {
      key: 'unidade_id',
      header: 'Unidade',
      render: row =>
        unidades?.data.find(u => u.id === row.unidade_id)?.nome ?? '—',
    },
    ...colunas_fixas.slice(2),
  ]

  return (
    <PagedDataTable
      columns={columns}
      queryKey={[PRODUTOS_QUERY_KEY, 'list', params]}
      queryFn={() => listProdutos(params)}
      label="Resultados de produtos"
      errorMessage="Não foi possível carregar os produtos."
      emptyMessage="Nenhum produto cadastrado."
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
