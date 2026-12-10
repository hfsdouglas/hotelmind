import type { Hospede } from '@hotelmind/contracts'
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
import {
  HOSPEDE_SEARCH_MIN_LENGTH,
  useHospedeSearch,
} from '@/hooks/use_hospedes'
import { mask_phone } from '@/hooks/use_phone_mask'
import { format_document } from '@/schemas/hospedes/hospede_schema'

const SEARCH_DEBOUNCE_MS = 300

export interface HospedeSearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (hospede: Hospede) => void
}

function HospedeSearchResults({
  term,
  onSelect,
}: {
  term: string
  onSelect: (hospede: Hospede) => void
}) {
  const search = useHospedeSearch(term)

  if (term.trim().length < HOSPEDE_SEARCH_MIN_LENGTH) {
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
      {search.data.map(hospede => {
        const document = format_document(
          hospede.tipo_documento,
          hospede.numero_documento
        )
        return (
          <li key={hospede.id} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-medium">{hospede.nome_completo}</p>
              <p className="truncate text-muted-foreground">
                {[
                  document,
                  hospede.telefone ? mask_phone(hospede.telefone) : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {hospede.email && (
                <p className="truncate text-muted-foreground">
                  {hospede.email}
                </p>
              )}
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onSelect(hospede)}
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
export function HospedeSearchDialog({
  open,
  onOpenChange,
  onSelect,
}: HospedeSearchDialogProps) {
  const [busca, setBusca] = useState('')
  const term = useDebouncedValue(busca, SEARCH_DEBOUNCE_MS)
  const input_id = useId()

  function handle_open_change(next: boolean) {
    if (!next) setBusca('')
    onOpenChange(next)
  }

  function handle_select(hospede: Hospede) {
    onSelect(hospede)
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
        <HospedeSearchResults term={term} onSelect={handle_select} />
      </DialogContent>
    </Dialog>
  )
}
