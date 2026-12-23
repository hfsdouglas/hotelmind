import type { CategoriaProduto } from '@hotelmind/contracts'
import { Badge, Button, type Column } from '@hotelmind/ui'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { DialogExcluir } from '@/components/common/dialog_excluir'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import {
  CATEGORIAS_PRODUTOS_QUERY_KEY,
  useDeleteCategoriaProduto,
} from '@/hooks/use_categorias_produtos'
import { listCategoriasProdutos } from '@/mocks/categorias_produtos/http-list-categorias-produtos'

interface CategoriasProdutosTableProps {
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

export function CategoriasProdutosTable({
  pagina,
  limite,
  busca,
  ordenar_por,
  direcao,
  isPending,
  onPageChange,
  onLimitChange,
  onSort,
}: CategoriasProdutosTableProps) {
  const [excluindo, set_excluindo] = useState<CategoriaProduto | null>(null)
  const remover = useDeleteCategoriaProduto()
  const params = { pagina, limite, busca, direcao }

  const columns: Column<CategoriaProduto>[] = [
    { key: 'nome', header: 'Nome', sortable: true },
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
              to={`/aeb/categorias/${row.id}/editar`}
              aria-label={`Editar ${row.nome}`}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Excluir ${row.nome}`}
            onClick={() => set_excluindo(row)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ]

  function excluir(id: string) {
    remover.mutate(id, {
      onSuccess: () => toast.success('Categoria excluída.'),
      onError: error => toast.error(error.message),
      onSettled: () => set_excluindo(null),
    })
  }

  return (
    <>
      <PagedDataTable
        columns={columns}
        queryKey={[CATEGORIAS_PRODUTOS_QUERY_KEY, 'list', params]}
        queryFn={() => listCategoriasProdutos(params)}
        label="Resultados de categorias"
        errorMessage="Não foi possível carregar as categorias."
        emptyMessage="Nenhuma categoria cadastrada."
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
      {excluindo && (
        <DialogExcluir
          titulo="Excluir categoria"
          nome={excluindo.nome}
          isPending={remover.isPending}
          onConfirm={() => excluir(excluindo.id)}
          onClose={() => set_excluindo(null)}
        />
      )}
    </>
  )
}
