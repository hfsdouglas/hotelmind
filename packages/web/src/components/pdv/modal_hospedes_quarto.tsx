import {
  Badge,
  Button,
  cn,
  Dialog,
  DialogContent,
  Skeleton,
} from '@hotelmind/ui'
import { usePdvHospedesQuarto } from '@/hooks/use_pdv_hospedes'
import { iniciais } from '@/lib/iniciais'
import type { PdvHospede } from '@/types/pdv'
import { PDV_PILL } from '@/util/pdv_estilos'
import { PdvModalHeader } from './pdv_modal_header'

interface ModalHospedesQuartoProps {
  hospede: PdvHospede
  onClose: () => void
}

export function ModalHospedesQuarto({
  hospede,
  onClose,
}: ModalHospedesQuartoProps) {
  const { data: hospedes, isPending } = usePdvHospedesQuarto(hospede.quarto)

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent
        hideCloseButton
        className="max-w-[460px] gap-4 p-5 shadow-xl sm:rounded-lg"
      >
        <PdvModalHeader
          title={`Hóspedes do Quarto ${hospede.quarto}`}
          description={`${hospede.categoria_quarto} · Reserva ${hospede.reserva_numero}`}
        />

        <div className="flex flex-col gap-2.5" aria-busy={isPending}>
          {isPending && <Skeleton className="h-16" />}
          {hospedes?.length === 0 && (
            <p className="text-body-sm text-muted-foreground">
              Nenhum outro hóspede cadastrado neste quarto.
            </p>
          )}
          {hospedes?.map(item => (
            <div
              key={item.id}
              className={cn(
                'flex flex-col gap-2 rounded-md border p-3.5',
                item.titular
                  ? 'border-primary/40 bg-table-row-selected/50'
                  : 'border-border bg-surface-tile'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    aria-hidden="true"
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-full text-label-sm',
                      item.titular
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-foreground'
                    )}
                  >
                    {iniciais(item.nome)}
                  </div>
                  <div>
                    <p className="text-label-lg">{item.nome}</p>
                    <p className="text-body-sm text-muted-foreground">
                      {item.titular
                        ? 'Titular da reserva · Comanda vinculada'
                        : `Acompanhante · ${
                            item.menor
                              ? 'Menor de idade'
                              : 'Sem restrições alimentícias'
                          }`}
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    PDV_PILL,
                    item.titular
                      ? 'border-info/30 bg-info/10 text-info'
                      : 'border-border bg-secondary text-muted-foreground'
                  )}
                >
                  {item.titular ? 'Titular' : 'Hóspede'}
                </Badge>
              </div>
              {item.restricoes.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2">
                  <span className="text-label-sm text-muted-foreground">
                    Restrições:
                  </span>
                  {item.restricoes.map(restricao => (
                    <Badge
                      key={restricao}
                      variant="warning"
                      className="rounded-full px-2 py-0.5 text-label-sm font-medium"
                    >
                      {restricao}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <footer className="flex items-center justify-end gap-3 border-t border-border pt-2">
          <Button
            type="button"
            size="sm"
            className="hover:bg-primary-deep"
            onClick={onClose}
          >
            Fechar
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
