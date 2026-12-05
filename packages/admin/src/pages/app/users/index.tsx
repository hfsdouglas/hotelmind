import type { Column } from '@hotelmind/ui'
import { Button, ListPageLayout, SearchBar } from '@hotelmind/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import type { User } from '@/api/users.service'
import { usersService } from '@/api/users.service'
import { PagedDataTable } from '@/components/data-table/paged_data_table'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'

export function UsersPage() {
  usePageTitle('Usuários')
  const qc = useQueryClient()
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
  } = usePaginacao()

  const { mutate: deleteUser } = useMutation({
    mutationFn: usersService.delete,
    onSuccess: () => {
      toast.success('Usuário removido.')
      qc.invalidateQueries({ queryKey: ['admin:users'] })
    },
    onError: () => toast.error('Erro ao remover usuário.'),
  })

  const columns: Column<User>[] = [
    { key: 'nome_completo', header: 'Nome', sortable: true },
    { key: 'email', header: 'E-mail', sortable: true },
    { key: 'cpf', header: 'CPF', sortable: true },
    {
      key: 'acoes',
      header: '',
      render: row => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link to={`/usuarios/${row.id}/editar`}>
              <Pencil className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (confirm('Remover este usuário?')) deleteUser(row.id)
            }}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <ListPageLayout
      title="Usuários"
      action={
        <Button asChild size="sm">
          <Link to="/usuarios/novo">
            <Plus className="mr-1 h-4 w-4" />
            Novo usuário
          </Link>
        </Button>
      }
      searchBar={
        <SearchBar defaultValue={busca} onSearch={v => setParam('busca', v)} />
      }
    >
      <PagedDataTable
        columns={columns}
        queryKey={['admin:users', pagina, limite, busca, ordenar_por, direcao]}
        queryFn={() =>
          usersService.list({
            pagina,
            limite,
            busca,
            ordenar_por,
            direcao,
          })
        }
        label="Resultados de usuários"
        isPending={isPending}
        pagina={pagina}
        limite={limite}
        onPageChange={setPagina}
        onLimitChange={v => setParam('limite', String(v))}
        ordenar_por={ordenar_por}
        direcao={direcao}
        onSort={toggleSort}
      />
    </ListPageLayout>
  )
}
