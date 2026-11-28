import type { Guest } from '@hotelmind/contracts'
import { Button } from '@hotelmind/ui'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { GuestSearchDialog } from '@/components/guests/guest_search_dialog'

export interface GuestSearchButtonProps {
  onSelect: (guest: Guest) => void
  disabled?: boolean
}

/** Magnifier next to "Nome Completo" that opens the guest search (RF01). */
export function GuestSearchButton({
  onSelect,
  disabled,
}: GuestSearchButtonProps) {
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
      <GuestSearchDialog
        open={open}
        onOpenChange={setOpen}
        onSelect={onSelect}
      />
    </>
  )
}
