import type { Guest } from '@hotelmind/contracts'
import { Button, ListPageLayout, SearchBar } from '@hotelmind/ui'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DeleteGuestDialog } from '@/components/guests/delete_guest_dialog'
import { GuestsTable } from '@/components/guests/guests_table'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePaginacao } from '@/hooks/use_paginacao'

export function GuestsPage() {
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
  const [guest_to_delete, set_guest_to_delete] = useState<Guest | null>(null)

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
      <GuestsTable
        pagina={pagina}
        limite={limite}
        busca={busca}
        ordenar_por={ordenar_por}
        direcao={direcao}
        isPending={isPending}
        onPageChange={setPagina}
        onLimitChange={v => setParam('limite', v)}
        onSort={toggleSort}
        onDelete={set_guest_to_delete}
      />
      {guest_to_delete && (
        <DeleteGuestDialog
          guest={guest_to_delete}
          onClose={() => set_guest_to_delete(null)}
        />
      )}
    </ListPageLayout>
  )
}
