import {
  Badge,
  Button,
  cn,
  Dialog,
  DialogContent,
  StatusDot,
} from '@hotelmind/ui'
import { Ban, History, RefreshCw } from 'lucide-react'
import type { PdvComanda, PdvNfceEventoTipo } from '@/types/pdv'
import {
  formatar_chave_acesso,
  formatar_data_hora_simples,
  formatar_evento_data,
} from '@/util/pdv_conta'
import { PDV_PILL } from '@/util/pdv_estilos'
import { PdvModalHeader } from './pdv_modal_header'
import { NFCE_STATUS_TOM } from './pdv_nfce_chip'

const EVENTO: Record<
  PdvNfceEventoTipo,
  { tom: 'success' | 'destructive' | 'muted'; caixa: string }
> = {
  autorizada: { tom: 'success', caixa: 'border-success/40 bg-success/5' },
  rejeicao: {
    tom: 'destructive',
    caixa: 'border-destructive/40 bg-destructive/5',
  },
  erro: { tom: 'destructive', caixa: 'border-destructive/40 bg-destructive/5' },
  cancelamento: { tom: 'muted', caixa: 'border-border bg-muted/40' },
}

const STATUS_ROTULO = {
  indisponivel: 'Indisponível',
  pendente: 'Pendente',
  autorizada: 'Autorizada',
  rejeitada: 'Rejeitada',
  cancelada: 'Cancelada',
} as const

interface ModalHistoricoNfceProps {
  comanda: PdvComanda
  isPending: boolean
  onResend: () => void
  onCancelNfce: () => void
  onClose: () => void
}

export function ModalHistoricoNfce({
  comanda,
  isPending,
  onResend,
  onCancelNfce,
  onClose,
}: ModalHistoricoNfceProps) {
  const { nfce } = comanda
  const autorizada = nfce.status === 'autorizada'
  const reenviavel = nfce.status === 'rejeitada' || nfce.status === 'pendente'
  const tom = NFCE_STATUS_TOM[nfce.status]

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent
        hideCloseButton
        className="max-h-[90vh] max-w-[520px] gap-4 overflow-y-auto p-5 shadow-xl sm:rounded-lg"
      >
        <PdvModalHeader
          icon={History}
          title="Histórico da NFC-e"
          titleAdornment={
            <Badge
              variant="outline"
              className={cn(
                PDV_PILL,
                'gap-1.5',
                autorizada
                  ? 'border-success/25 bg-success/15 text-success'
                  : 'border-border bg-secondary text-foreground'
              )}
            >
              <StatusDot tone={tom} />
              {STATUS_ROTULO[nfce.status]}
            </Badge>
          }
          description={`Comanda ${comanda.numero}${nfce.numero ? ` · NFC-e nº ${nfce.numero}` : ''}${nfce.serie ? ` · Série ${nfce.serie}` : ''}`}
        />

        {nfce.chave_acesso && (
          <div className="flex flex-col gap-2.5 rounded-md border border-border bg-surface-inset p-3.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-label-sm text-muted-foreground">
                Chave de acesso
              </span>
              <span className="text-body-sm tabular-nums">
                {formatar_chave_acesso(nfce.chave_acesso)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-label-sm text-muted-foreground">
                  Protocolo de autorização
                </span>
                <span className="text-body-sm tabular-nums">
                  {nfce.protocolo}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 text-right">
                <span className="text-label-sm text-muted-foreground">
                  Emissão
                </span>
                <span className="text-body-sm tabular-nums">
                  {nfce.emitida_em
                    ? formatar_data_hora_simples(nfce.emitida_em)
                    : '-'}
                </span>
              </div>
            </div>
          </div>
        )}

        <section
          aria-label="Eventos, rejeições e erros"
          className="flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-label-lg">Eventos, rejeições e erros</h3>
            <span className="text-body-sm tabular-nums text-muted-foreground">
              {nfce.eventos.length}{' '}
              {nfce.eventos.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>
          {nfce.eventos.length === 0 && (
            <p className="rounded-md border border-dashed p-4 text-center text-body-sm text-muted-foreground">
              Nenhum evento registrado. A NFC-e ainda não foi emitida para esta
              comanda.
            </p>
          )}
          <ol className="flex flex-col gap-2">
            {nfce.eventos.map(evento => (
              <li
                key={evento.id}
                className={cn(
                  'flex flex-col gap-1 rounded-md border p-3',
                  EVENTO[evento.tipo].caixa
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-label-sm">
                    <StatusDot tone={EVENTO[evento.tipo].tom} />
                    {evento.titulo}
                  </span>
                  <span className="text-body-sm tabular-nums text-muted-foreground">
                    {formatar_evento_data(evento.ocorrido_em)}
                  </span>
                </div>
                <p className="pl-3.5 text-body-sm text-muted-foreground">
                  {evento.descricao}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <footer className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <Button
            type="button"
            variant="ghost"
            title="Disponível apenas quando a NFC-e está autorizada"
            size="sm"
            className="gap-2 border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive"
            disabled={!autorizada || isPending}
            onClick={onCancelNfce}
          >
            <Ban className="size-3.5" aria-hidden="true" />
            Cancelar NFC-e
          </Button>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-2 shadow-none"
              disabled={!reenviavel || isPending}
              onClick={onResend}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              {isPending ? 'Enviando...' : 'Reenviar'}
            </Button>
            <Button
              type="button"
              size="sm"
              className="hover:bg-primary-deep"
              onClick={onClose}
            >
              Fechar
            </Button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
