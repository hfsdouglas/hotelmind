import type { Guest } from '@hotelmind/contracts'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from '@hotelmind/ui'
import { Loader2 } from 'lucide-react'
import { useId, useState } from 'react'
import { useDebouncedValue } from '@/hooks/use_debounced_value'
import { GUEST_SEARCH_MIN_LENGTH, useGuestSearch } from '@/hooks/use_guests'
import { mask_phone } from '@/hooks/use_phone_mask'
import { format_document } from '@/schemas/guests/guest_schema'

const SEARCH_DEBOUNCE_MS = 300

export interface GuestSearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (guest: Guest) => void
}

function GuestSearchResults({
  term,
  onSelect,
}: {
  term: string
  onSelect: (guest: Guest) => void
}) {
  const search = useGuestSearch(term)

  if (term.trim().length < GUEST_SEARCH_MIN_LENGTH) {
    return (
      <p className="text-sm text-muted-foreground">
        Digite ao menos 2 caracteres para buscar.
      </p>
    )
  }
  if (search.isPending) {
    return (
      <div
        role="status"
        aria-label="Buscando hóspedes"
        className="flex justify-center py-6"
      >
        <Loader2
          aria-hidden="true"
          className="h-5 w-5 animate-spin text-muted-foreground"
        />
      </div>
    )
  }
  if (search.isError) {
    return (
      <p className="text-sm text-destructive">
        Não foi possível buscar hóspedes. Tente novamente.
      </p>
    )
  }
  if (search.data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Nenhum hóspede encontrado</p>
    )
  }

  return (
    <ul className="max-h-80 divide-y overflow-y-auto">
      {search.data.map(guest => {
        const document = format_document(
          guest.tipo_documento,
          guest.numero_documento
        )
        return (
          <li key={guest.id} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-medium">{guest.nome_completo}</p>
              <p className="truncate text-muted-foreground">
                {[document, guest.telefone ? mask_phone(guest.telefone) : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {guest.email && (
                <p className="truncate text-muted-foreground">{guest.email}</p>
              )}
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onSelect(guest)}
            >
              Selecionar
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

/** Modal to find a registered guest by name, phone, CPF or e-mail (RF02). */
export function GuestSearchDialog({
  open,
  onOpenChange,
  onSelect,
}: GuestSearchDialogProps) {
  const [busca, setBusca] = useState('')
  const term = useDebouncedValue(busca, SEARCH_DEBOUNCE_MS)
  const input_id = useId()

  function handle_open_change(next: boolean) {
    if (!next) setBusca('')
    onOpenChange(next)
  }

  function handle_select(guest: Guest) {
    onSelect(guest)
    handle_open_change(false)
  }

  return (
    <Dialog open={open} onOpenChange={handle_open_change}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buscar hóspede</DialogTitle>
          <DialogDescription>
            Selecione um hóspede cadastrado para preencher os dados.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor={input_id}>
            Buscar por nome, telefone, CPF ou e-mail
          </Label>
          <Input
            id={input_id}
            value={busca}
            onChange={event => setBusca(event.target.value)}
            autoComplete="off"
            autoFocus
          />
        </div>
        <GuestSearchResults term={term} onSelect={handle_select} />
      </DialogContent>
    </Dialog>
  )
}
