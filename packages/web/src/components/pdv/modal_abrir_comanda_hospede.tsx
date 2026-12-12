import {
  Button,
  Dialog,
  DialogContent,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { BedDouble, Check } from 'lucide-react'
import { useState } from 'react'
import type { PdvHospede, PdvMesa } from '@/types/pdv'
import { PdvHospedeSituacaoBadge } from './pdv_hospede_situacao_badge'
import { PdvModalHeader } from './pdv_modal_header'

const SEM_MESA = 'sem_mesa'

interface ModalAbrirComandaHospedeProps {
  hospede: PdvHospede
  /** All tables of the station; busy ones are listed but disabled. */
  mesas: PdvMesa[]
  isPending: boolean
  onConfirm: (mesa_identificacao: string | null) => void
  onClose: () => void
}

export function ModalAbrirComandaHospede({
  hospede,
  mesas,
  isPending,
  onConfirm,
  onClose,
}: ModalAbrirComandaHospedeProps) {
  const [mesa, set_mesa] = useState(SEM_MESA)

  return (
    <Dialog open onOpenChange={open => !open && !isPending && onClose()}>
      <DialogContent
        hideCloseButton
        className="max-w-[420px] gap-4 p-5 shadow-xl sm:rounded-lg"
      >
        <PdvModalHeader
          icon={BedDouble}
          title="Abrir comanda?"
          description="Confirme o hóspede para iniciar o atendimento."
          disabled={isPending}
        />

        <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-inset p-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-title-sm">{hospede.nome}</span>
            <span className="text-body-sm text-muted-foreground">
              Quarto {hospede.quarto} · {hospede.reserva_numero}
            </span>
          </div>
          <PdvHospedeSituacaoBadge situacao={hospede.situacao} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="pdv-mesa-select"
            className="text-label-sm text-muted-foreground"
          >
            Vincular mesa
          </Label>
          <Select value={mesa} onValueChange={set_mesa}>
            <SelectTrigger id="pdv-mesa-select" className="h-9 text-body-md">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEM_MESA}>
                Sem mesa (consumo direto)
              </SelectItem>
              {mesas.map(item => (
                <SelectItem
                  key={item.id}
                  value={item.identificacao}
                  disabled={item.status === 'ocupada'}
                >
                  Mesa {item.identificacao}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <footer className="flex items-center justify-end gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            className="gap-2 hover:bg-primary-deep"
            disabled={isPending}
            onClick={() => onConfirm(mesa === SEM_MESA ? null : mesa)}
          >
            <Check className="size-3.5" aria-hidden="true" />
            {isPending ? 'Abrindo...' : 'Abrir comanda'}
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
