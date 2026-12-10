import type { Hospede } from '@hotelmind/contracts'
import { Button, ListPageLayout, SearchBar } from '@hotelmind/ui'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DeleteHospedeDialog } from '@/components/hospedes/delete_hospede_dialog'
import { HospedesTable } from '@/components/hospedes/hospedes_table'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'

export function HospedesPage() {
  usePageTitle('Hóspedes')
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
  } = usePaginacao({ limite: 50 })
  const [hospede_to_delete, set_hospede_to_delete] = useState<Hospede | null>(
    null
  )

  return (
    <ListPageLayout
      title="Hóspedes"
      action={
        <Button asChild>
          <Link to="/recepcao/hospedes/novo">
            <Plus className="h-4 w-4 mr-2" />
            Novo hóspede
          </Link>
        </Button>
      }
      searchBar={
        <SearchBar
          value={busca}
          onSearch={v => setParam('busca', v)}
          placeholder="Pesquisar por nome, documento, e-mail ou telefone..."
        />
      }
    >
      <HospedesTable
        pagina={pagina}
        limite={limite}
        busca={busca}
        ordenar_por={ordenar_por}
        direcao={direcao}
        isPending={isPending}
        onPageChange={setPagina}
        onLimitChange={v => setParam('limite', v)}
        onSort={toggleSort}
        onDelete={set_hospede_to_delete}
      />
      {hospede_to_delete && (
        <DeleteHospedeDialog
          hospede={hospede_to_delete}
          onClose={() => set_hospede_to_delete(null)}
        />
      )}
    </ListPageLayout>
  )
}
