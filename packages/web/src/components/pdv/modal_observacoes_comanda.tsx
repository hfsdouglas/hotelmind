import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  Textarea,
} from '@hotelmind/ui'
import { X } from 'lucide-react'
import { useState } from 'react'
import { PDV_FECHAR_MODAL } from '@/util/pdv_estilos'

interface ModalObservacoesComandaProps {
  observacoes: string
  somente_leitura: boolean
  isPending: boolean
  onSave: (observacoes: string) => void
  onClose: () => void
}

export function ModalObservacoesComanda({
  observacoes,
  somente_leitura,
  isPending,
  onSave,
  onClose,
}: ModalObservacoesComandaProps) {
  const [texto, set_texto] = useState(observacoes)

  return (
    <Dialog open onOpenChange={open => !open && !isPending && onClose()}>
      <DialogContent
        hideCloseButton
        aria-describedby={undefined}
        className="max-w-[420px] gap-4 p-5 shadow-xl sm:rounded-lg"
      >
        <header className="flex items-center justify-between gap-4">
          <DialogTitle className="text-headline-md leading-5">
            Observações da comanda
          </DialogTitle>
          <DialogClose aria-label="Fechar janela" className={PDV_FECHAR_MODAL}>
            <X className="size-3.5" aria-hidden="true" />
          </DialogClose>
        </header>
        <Textarea
          rows={4}
          aria-label="Observações gerais da comanda"
          className="p-3 text-body-md"
          placeholder="Ex.: Alergia a frutos do mar, servir bebidas antes..."
          value={texto}
          readOnly={somente_leitura}
          onChange={event => set_texto(event.target.value)}
        />
        <footer className="flex items-center justify-end gap-3 border-t border-border pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={onClose}
          >
            Cancelar
          </Button>
          {!somente_leitura && (
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => onSave(texto.trim())}
            >
              {isPending ? 'Salvando...' : 'Salvar observação'}
            </Button>
          )}
        </footer>
      </DialogContent>
    </Dialog>
  )
}
