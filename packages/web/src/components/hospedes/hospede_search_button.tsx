import type { Hospede } from '@hotelmind/contracts'
import { Button } from '@hotelmind/ui'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { HospedeSearchDialog } from '@/components/hospedes/hospede_search_dialog'

export interface HospedeSearchButtonProps {
  onSelect: (hospede: Hospede) => void
  disabled?: boolean
}

/** Magnifier next to "Nome Completo" that opens the guest search (RF01). */
export function HospedeSearchButton({
  onSelect,
  disabled,
}: HospedeSearchButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Buscar hóspede cadastrado"
        title="Buscar hóspede"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Search aria-hidden="true" className="h-4 w-4" />
      </Button>
      <HospedeSearchDialog
        open={open}
        onOpenChange={setOpen}
        onSelect={onSelect}
      />
    </>
  )
}
