import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  Label,
  Textarea,
  Thumbnail,
} from '@hotelmind/ui'
import { Check, Utensils } from 'lucide-react'
import { useState } from 'react'
import { formatar_brl } from '@/lib/reserva_format'
import type { PdvComandaItem } from '@/types/pdv'
import { preco_unitario } from '@/util/pdv_conta'
import { PdvModalHeader } from './pdv_modal_header'

interface ModalItemAdicionaisProps {
  item: PdvComandaItem
  isPending: boolean
  onSave: (adicional_ids: string[], observacao: string) => void
  onClose: () => void
}

export function ModalItemAdicionais({
  item,
  isPending,
  onSave,
  onClose,
}: ModalItemAdicionaisProps) {
  const [selecionados, set_selecionados] = useState(
    () => new Set(item.adicionais.map(a => a.id))
  )
  const [observacao, set_observacao] = useState(item.observacao)

  const escolhidos = item.adicionais_disponiveis.filter(a =>
    selecionados.has(a.id)
  )
  const total = preco_unitario(item.preco_base, escolhidos) * item.quantidade

  function alternar(id: string, marcado: boolean) {
    set_selecionados(atual => {
      const proximo = new Set(atual)
      if (marcado) proximo.add(id)
      else proximo.delete(id)
      return proximo
    })
  }

  return (
    <Dialog open onOpenChange={open => !open && !isPending && onClose()}>
      <DialogContent
        hideCloseButton
        className="max-w-[440px] gap-4 p-5 shadow-xl sm:rounded-lg"
      >
        <PdvModalHeader
          disabled={isPending}
          media={
            <Thumbnail
              src={item.imagem_url}
              alt={item.nome}
              className="size-9"
              fallback={<Utensils className="size-4" />}
            />
          }
          title={item.nome}
          description={`${item.categoria} · Cód. ${item.codigo} · Base ${formatar_brl(item.preco_base)}`}
        />

        {item.adicionais_disponiveis.length > 0 && (
          <fieldset className="flex flex-col gap-2.5">
            <legend className="sr-only">Adicionais</legend>
            <div
              className="flex items-center justify-between gap-2"
              aria-hidden="true"
            >
              <span className="text-label-lg">Adicionais</span>
              <span className="text-label-sm text-muted-foreground">
                Opcional
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {item.adicionais_disponiveis.map(adicional => (
                <Label
                  key={adicional.id}
                  htmlFor={`adicional-${adicional.id}`}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border bg-surface-tile px-3.5 py-2.5 font-normal hover:bg-table-row-hover"
                >
                  <span className="flex items-center gap-3">
                    <Checkbox
                      id={`adicional-${adicional.id}`}
                      checked={selecionados.has(adicional.id)}
                      onCheckedChange={marcado =>
                        alternar(adicional.id, marcado === true)
                      }
                    />
                    <span className="text-body-md">{adicional.nome}</span>
                  </span>
                  <span className="text-body-sm tabular-nums text-muted-foreground">
                    + {formatar_brl(adicional.preco)}
                  </span>
                </Label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="pdv-item-observacoes" className="text-label-lg">
            Observações do item
          </Label>
          <Textarea
            id="pdv-item-observacoes"
            rows={3}
            className="p-3 text-body-md"
            placeholder="Ex.: Ponto da carne, sem cebola, molho à parte..."
            value={observacao}
            onChange={event => set_observacao(event.target.value)}
          />
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-border pt-3">
          <div className="flex flex-col">
            <span className="text-label-sm text-muted-foreground">
              Total do item
            </span>
            <output className="text-headline-md tabular-nums">
              {formatar_brl(total)}
            </output>
          </div>
          <div className="flex items-center gap-2.5">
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
              onClick={() => onSave([...selecionados], observacao.trim())}
            >
              <Check className="size-3.5" aria-hidden="true" />
              {isPending ? 'Salvando...' : 'Salvar item'}
            </Button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
