import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@hotelmind/ui'
import { Printer } from 'lucide-react'
import {
  fichas_pendentes,
  rotulo_ficha_status,
  rotulo_hospede,
} from '@/lib/fnrh'
import {
  formatar_brl,
  formatar_data,
  formatar_diarias,
  formatar_pessoas,
} from '@/lib/reserva_format'
import { is_check_in_antecipado } from '@/lib/reserva_status'
import type { Reservation } from '@/types/calendario_reserva'

const ROTULO_IMPRIMIR_FNRH = 'Imprimir fichas FNRH'

interface ModalCheckInReservaProps {
  open: boolean
  reservation: Reservation | null
  hoje: Date
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirmar: () => void
  onPreencherFnrh: (reservation: Reservation) => void
  onImprimirFnrh: (reservation: Reservation) => void
}

function Campo({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <span className="text-muted-foreground">{label}</span>
      <p className="font-medium">{children}</p>
    </div>
  )
}

export function ModalCheckInReserva({
  open,
  reservation,
  hoje,
  isPending,
  onOpenChange,
  onConfirmar,
  onPreencherFnrh,
  onImprimirFnrh,
}: ModalCheckInReservaProps) {
  const pendentes = reservation ? fichas_pendentes(reservation.hospedes) : []
  const tem_pendencias = pendentes.length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-xl max-h-[90vh] overflow-y-auto"
        onOpenAutoFocus={evento => {
          // Evita abrir a dica do botão de impressão (primeiro foco) e
          // prender o Escape no tooltip em vez de fechar o diálogo.
          evento.preventDefault()
          if (evento.currentTarget instanceof HTMLElement) {
            evento.currentTarget.focus()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Confirmar check-in</DialogTitle>
          <DialogDescription>
            Revise os dados da reserva antes de confirmar a entrada.
          </DialogDescription>
        </DialogHeader>

        {reservation && (
          <div className="space-y-4 text-sm">
            {is_check_in_antecipado(reservation.checkIn, hoje) && (
              <p
                role="alert"
                className="rounded-md border border-status-checkin/40 bg-status-checkin/10 p-2 text-status-checkin-foreground"
              >
                {`Check-in antecipado: a entrada prevista é ${formatar_data(reservation.checkIn)}`}
              </p>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Campo label="Reserva">{reservation.codigo}</Campo>
              <Campo label="Titular">{reservation.titular.nome}</Campo>
              <Campo label="Suíte">
                <span>{reservation.quarto_identificacao}</span>
                {' - '}
                <span>{reservation.categoria_nome}</span>
              </Campo>
              <Campo label="Período">
                <span>{formatar_data(reservation.checkIn)}</span>
                {' - '}
                <span>{formatar_data(reservation.checkOut)}</span>
                {' ('}
                <span>{formatar_diarias(reservation.diarias)}</span>
                {')'}
              </Campo>
              <Campo label="Pessoas">{formatar_pessoas(reservation)}</Campo>
              {reservation.regime_titulo && (
                <Campo label="Regime">{reservation.regime_titulo}</Campo>
              )}
              {reservation.parceiro_nome && (
                <Campo label="Parceiro">{reservation.parceiro_nome}</Campo>
              )}
              <Campo label="Valor total">
                {formatar_brl(reservation.valor_total)}
              </Campo>
            </div>

            <div className="space-y-1">
              <h3 className="font-semibold">Observações</h3>
              <p className="whitespace-pre-wrap text-muted-foreground">
                {reservation.observacoes || 'Sem observações'}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold">FNRH</h3>
              {reservation.total_hospedes === 0 ? (
                <p>Nenhuma ficha FNRH cadastrada</p>
              ) : (
                <p>{`${reservation.fichas_preenchidas} de ${reservation.total_hospedes} fichas FNRH preenchidas`}</p>
              )}
              {tem_pendencias && (
                <div className="space-y-1">
                  <p className="font-medium">
                    {`${pendentes.length} ${pendentes.length === 1 ? 'ficha FNRH pendente' : 'fichas FNRH pendentes'}`}
                  </p>
                  <ul className="list-disc pl-5">
                    {pendentes.map(h => (
                      <li key={h.posicao}>
                        {`${rotulo_hospede(h)} - ${rotulo_ficha_status(h.ficha_status)}`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={ROTULO_IMPRIMIR_FNRH}
                  disabled={!reservation || reservation.total_hospedes === 0}
                  onClick={() => reservation && onImprimirFnrh(reservation)}
                >
                  <Printer aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{ROTULO_IMPRIMIR_FNRH}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {tem_pendencias ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={!reservation}
                onClick={() => reservation && onPreencherFnrh(reservation)}
              >
                Preencher FNRH
              </Button>
              <Button
                type="button"
                disabled={isPending}
                onClick={() => onConfirmar()}
              >
                Check-in
              </Button>
            </>
          ) : (
            <Button
              type="button"
              disabled={isPending}
              onClick={() => onConfirmar()}
            >
              Check-in
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
