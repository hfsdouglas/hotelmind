import { Button, ListPageLayout, SearchBar } from '@hotelmind/ui'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProdutosTable } from '@/components/produtos/produtos_table'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'

export function ProdutosPage() {
  usePageTitle('Produtos')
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
      title="Produtos"
      action={
        <Button asChild>
          <Link to="/aeb/produtos/novo">
            <Plus className="h-4 w-4 mr-2" />
            Novo produto
          </Link>
        </Button>
      }
      searchBar={
        <SearchBar
          value={busca}
          onSearch={v => setParam('busca', v)}
          placeholder="Pesquisar por SKU ou nome..."
        />
      }
    >
      <ProdutosTable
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
