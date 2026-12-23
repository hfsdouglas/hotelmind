import { Button, ListPageLayout, SearchBar } from '@hotelmind/ui'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CategoriasProdutosTable } from '@/components/categorias_produtos/categorias_produtos_table'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'

export function CategoriasProdutosPage() {
  usePageTitle('Categorias')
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
  } = usePaginacao({ limite: 50, ordenar_por: 'nome' })

  return (
    <ListPageLayout
      title="Categorias"
      action={
        <Button asChild>
          <Link to="/aeb/categorias/novo">
            <Plus className="h-4 w-4 mr-2" />
            Nova categoria
          </Link>
        </Button>
      }
      searchBar={
        <SearchBar
          value={busca}
          onSearch={v => setParam('busca', v)}
          placeholder="Pesquisar por nome..."
        />
      }
    >
      <CategoriasProdutosTable
        pagina={pagina}
        limite={limite}
        busca={busca}
        ordenar_por={ordenar_por}
        direcao={direcao}
        isPending={isPending}
        onPageChange={setPagina}
        onLimitChange={v => setParam('limite', v)}
        onSort={toggleSort}
      />
    </ListPageLayout>
  )
}
