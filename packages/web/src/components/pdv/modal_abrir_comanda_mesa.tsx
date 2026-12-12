import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  Input,
  Label,
} from '@hotelmind/ui'
import { Search, Utensils } from 'lucide-react'
import { useState } from 'react'
import { useDebouncedValue } from '@/hooks/use_debounced_value'
import { usePdvHospedes } from '@/hooks/use_pdv_hospedes'
import type { PdvHospede } from '@/types/pdv'
import { PDV_PILL } from '@/util/pdv_estilos'
import { PdvHospedeLista } from './pdv_hospede_lista'
import { PdvModalHeader } from './pdv_modal_header'

interface ModalAbrirComandaMesaProps {
  mesa: string
  estacao: string
  salao: string
  isPending: boolean
  onConfirm: (hospede_id: string | null) => void
  onClose: () => void
}

export function ModalAbrirComandaMesa({
  mesa,
  estacao,
  salao,
  isPending,
  onConfirm,
  onClose,
}: ModalAbrirComandaMesaProps) {
  const [busca, set_busca] = useState('')
  const [hospede, set_hospede] = useState<PdvHospede | null>(null)
  const debounced = useDebouncedValue(busca, 250)
  const { data: hospedes = [], isFetching } = usePdvHospedes(debounced)

  return (
    <Dialog open onOpenChange={open => !open && !isPending && onClose()}>
      <DialogContent
        hideCloseButton
        className="max-w-[420px] gap-0 p-5 shadow-xl sm:rounded-lg"
      >
        <div className="mb-4">
          <PdvModalHeader
            icon={Utensils}
            title="Abrir comanda?"
            description="Confirme os dados para iniciar o atendimento."
            disabled={isPending}
          />
        </div>

        <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-border bg-surface-inset p-4">
          <div>
            <p className="text-title-sm">Mesa {mesa}</p>
            <p className="text-body-sm text-muted-foreground">
              {estacao} · {salao}
            </p>
          </div>
          <Badge
            variant="secondary"
            className={`${PDV_PILL} bg-card text-muted-foreground`}
          >
            Livre
          </Badge>
        </div>

        <div className="mb-5 flex flex-col gap-2.5">
          <Label
            htmlFor="pdv-hospede-busca"
            className="text-label-sm text-muted-foreground"
          >
            Vincular hóspede
          </Label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="pdv-hospede-busca"
              type="search"
              className="h-9 pl-9 text-body-md"
              placeholder="Buscar hóspede pelo nome..."
              value={busca}
              onChange={event => set_busca(event.target.value)}
            />
          </div>
          <div className="max-h-56 overflow-y-auto" aria-busy={isFetching}>
            <PdvHospedeLista
              variante="compacta"
              label="Hóspedes disponíveis"
              hospedes={hospedes}
              selecionadoId={hospede?.id ?? null}
              onSelect={selecionado =>
                set_hospede(atual =>
                  atual?.id === selecionado.id ? null : selecionado
                )
              }
            />
          </div>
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
            className="hover:bg-primary-deep"
            disabled={isPending}
            onClick={() => onConfirm(hospede?.id ?? null)}
          >
            {isPending ? 'Abrindo...' : 'Abrir comanda'}
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
