import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@hotelmind/ui'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ReservaCabecalho } from '@/components/reservas/reserva_cabecalho'
import { ReservaStatusBadge } from '@/components/reservas/reserva_status_badge'
import { format_hospede_phone } from '@/lib/contato_hospede_format'
import type { Reservation } from '@/types/calendario_reserva'
import { DiariasReservaTabela } from './diarias_reserva_tabela'

const ORIGEM_DIRETA = 'Balcão / Reserva Direta'
const SEM_VALOR = '-'

interface ModalDetalhesReservaProps {
  open: boolean
  reservation: Reservation | null
  onOpenChange: (open: boolean) => void
}

function Campo({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-foreground">{children}</dd>
    </div>
  )
}

function Secao({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3 border-t pt-5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {titulo}
      </h3>
      {children}
    </section>
  )
}

export function ModalDetalhesReserva({
  open,
  reservation,
  onOpenChange,
}: ModalDetalhesReservaProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto scrollbar-none">
        <DialogHeader>
          <div className="flex items-center gap-3 pr-8">
            <DialogTitle>Detalhes da reserva</DialogTitle>
            {reservation && <ReservaStatusBadge status={reservation.status} />}
          </div>
          <DialogDescription className="font-mono text-xs">
            {reservation?.codigo}
          </DialogDescription>
        </DialogHeader>
        {reservation && (
          <div className="space-y-5 text-sm">
            <section>
              <ReservaCabecalho reservation={reservation} />
            </section>

            <Secao titulo="Titular">
              <dl className="grid gap-3">
                <Campo label="Nome">{reservation.titular.nome}</Campo>
                <Campo label="E-mail">
                  {reservation.titular.email ?? SEM_VALOR}
                </Campo>
                <Campo label="Telefone">
                  {format_hospede_phone(reservation.titular.telefone) ||
                    SEM_VALOR}
                </Campo>
              </dl>
            </Secao>

            <Secao titulo="Regime de alimentação">
              {reservation.regime_titulo ? (
                <p className="inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 font-medium">
                  <span
                    className="size-2.5 shrink-0 rounded-full border border-foreground/10"
                    style={{
                      backgroundColor:
                        reservation.regime_cor ?? 'var(--muted-foreground)',
                    }}
                  />
                  {reservation.regime_titulo}
                </p>
              ) : (
                <p className="text-muted-foreground">{SEM_VALOR}</p>
              )}
            </Secao>

            {reservation.observacoes && (
              <Secao titulo="Observações">
                <p className="whitespace-pre-wrap border-l-2 border-warning pl-3 text-foreground/90">
                  {reservation.observacoes}
                </p>
              </Secao>
            )}

            <Secao titulo="Diárias">
              <DiariasReservaTabela
                diarias={reservation.diarias_detalhadas}
                valor_desconto_total={reservation.valor_desconto_total}
                desconto_geral={reservation.desconto_geral}
                valor_total={reservation.valor_total}
              />
            </Secao>

            <Secao titulo="Dados adicionais">
              <dl className="grid gap-3">
                <Campo label="Origem">
                  {reservation.parceiro_nome ?? ORIGEM_DIRETA}
                </Campo>
                <Campo label="FNRH">
                  {`${reservation.fichas_preenchidas} de ${reservation.total_hospedes} fichas preenchidas`}
                </Campo>
              </dl>
            </Secao>
          </div>
        )}

        <DialogFooter>
          {reservation && (
            <Button asChild variant="outline">
              <Link
                to={`/reservas/${reservation.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir reserva
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
