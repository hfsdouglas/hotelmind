import { Button, Dialog, DialogContent } from '@hotelmind/ui'
import { Check, FileText } from 'lucide-react'
import { formatar_brl } from '@/lib/reserva_format'
import type { PdvComanda } from '@/types/pdv'
import { PdvModalHeader } from './pdv_modal_header'

interface ModalFinalizarComandaProps {
  comanda: PdvComanda
  isPending: boolean
  onConfirm: (emitir_nfce: boolean) => void
  onClose: () => void
}

export function ModalFinalizarComanda({
  comanda,
  isPending,
  onConfirm,
  onClose,
}: ModalFinalizarComandaProps) {
  const { itens, conta, hospede } = comanda

  return (
    <Dialog open onOpenChange={open => !open && !isPending && onClose()}>
      <DialogContent
        hideCloseButton
        className="max-w-[420px] gap-4 p-5 shadow-xl sm:rounded-lg"
      >
        <PdvModalHeader
          icon={FileText}
          disabled={isPending}
          title="Deseja emitir NFC-e?"
          description={`Comanda ${comanda.numero}${hospede ? ` · ${hospede.nome}` : ''}`}
        />

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-inset p-3.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-body-sm text-muted-foreground">
                Total da comanda
              </span>
              <span className="text-body-sm">
                {itens.length} {itens.length === 1 ? 'item' : 'itens'}
                {comanda.mesa_identificacao
                  ? ` · Mesa ${comanda.mesa_identificacao}`
                  : ''}
              </span>
            </div>
            <output className="text-headline-md tabular-nums">
              {formatar_brl(conta.total)}
            </output>
          </div>
          <p className="text-body-sm text-muted-foreground">
            Ao confirmar, a NFC-e será gerada junto com o encerramento da
            comanda.
          </p>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="border border-border shadow-none"
              disabled={isPending}
              onClick={() => onConfirm(false)}
            >
              Não emitir
            </Button>
            <Button
              type="button"
              size="sm"
              className="gap-2 hover:bg-primary-deep"
              disabled={isPending}
              onClick={() => onConfirm(true)}
            >
              <Check className="size-3.5" aria-hidden="true" />
              {isPending ? 'Finalizando...' : 'Emitir NFC-e'}
            </Button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
