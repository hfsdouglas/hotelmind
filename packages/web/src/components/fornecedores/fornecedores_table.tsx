import type { Fornecedor } from '@hotelmind/contracts'
import { Badge, Button, type Column } from '@hotelmind/ui'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { DialogExcluir } from '@/components/common/dialog_excluir'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import {
  FORNECEDORES_QUERY_KEY,
  useDeleteFornecedor,
} from '@/hooks/use_fornecedores'
import { listFornecedores } from '@/mocks/fornecedores/http-list-fornecedores'

interface FornecedoresTableProps {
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

export function FornecedoresTable({
  pagina,
  limite,
  busca,
  ordenar_por,
  direcao,
  isPending,
  onPageChange,
  onLimitChange,
  onSort,
}: FornecedoresTableProps) {
  const [excluindo, set_excluindo] = useState<Fornecedor | null>(null)
  const remover = useDeleteFornecedor()
  const params = { pagina, limite, busca, direcao }

  const columns: Column<Fornecedor>[] = [
    { key: 'nome', header: 'Nome', sortable: true },
    { key: 'cnpj', header: 'CNPJ' },
    { key: 'telefone', header: 'Telefone' },
    { key: 'email', header: 'E-mail' },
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
              to={`/aeb/fornecedores/${row.id}/editar`}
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
      onSuccess: () => toast.success('Fornecedor excluído.'),
      onError: error => toast.error(error.message),
      onSettled: () => set_excluindo(null),
    })
  }

  return (
    <>
      <PagedDataTable
        columns={columns}
        queryKey={[FORNECEDORES_QUERY_KEY, 'list', params]}
        queryFn={() => listFornecedores(params)}
        label="Resultados de fornecedores"
        errorMessage="Não foi possível carregar os fornecedores."
        emptyMessage="Nenhum fornecedor cadastrado."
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
          titulo="Excluir fornecedor"
          nome={excluindo.nome}
          isPending={remover.isPending}
          onConfirm={() => excluir(excluindo.id)}
          onClose={() => set_excluindo(null)}
        />
      )}
    </>
  )
}
