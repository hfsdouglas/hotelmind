import { Button, ListPageLayout, SearchBar } from '@hotelmind/ui'
import { Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  type ComandaStatusFiltro,
  ComandasFiltros,
} from '@/components/pdv/comandas_filtros'
import { ComandasTable } from '@/components/pdv/comandas_table'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'

/** `sem` na URL: o usuário limpou a data, então não há limite. */
const SEM_DATA = 'sem'

function ler_data(valor: string | null, hoje: string): string {
  if (valor === SEM_DATA) return ''
  return valor ?? hoje
}

export function PdvComandasPage() {
  usePageTitle('Comandas')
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
  } = usePaginacao({ limite: 50, ordenar_por: 'aberta_em', direcao: 'desc' })
  const [search_params] = useSearchParams()
  // en-CA formata a data local como AAAA-MM-DD
  const hoje = new Date().toLocaleDateString('en-CA')
  const data_inicio = ler_data(search_params.get('data_inicio'), hoje)
  const data_fim = ler_data(search_params.get('data_fim'), hoje)
  const status = (search_params.get('status') ??
    'aberta') as ComandaStatusFiltro

  return (
    <ListPageLayout
      title="Comandas"
      action={
        <Button asChild>
          <Link to="/pdv">
            <Plus className="h-4 w-4 mr-2" />
            Nova comanda
          </Link>
        </Button>
      }
      searchBar={
        <SearchBar
          value={busca}
          onSearch={v => setParam('busca', v)}
          placeholder="Pesquisar por comanda, mesa, hóspede, quarto ou usuário..."
          addon={
            <ComandasFiltros
              data_inicio={data_inicio}
              data_fim={data_fim}
              status={status}
              onDataInicioChange={v => setParam('data_inicio', v || SEM_DATA)}
              onDataFimChange={v => setParam('data_fim', v || SEM_DATA)}
              onStatusChange={v => setParam('status', v)}
            />
          }
        />
      }
    >
      <ComandasTable
        pagina={pagina}
        limite={limite}
        busca={busca}
        data_inicio={data_inicio}
        data_fim={data_fim}
        status={status}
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
