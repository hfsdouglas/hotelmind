import {
  Badge,
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@hotelmind/ui'
import {
  ArrowLeft,
  Check,
  ChevronUp,
  FileText,
  MessageSquareText,
  Receipt,
  Utensils,
} from 'lucide-react'
import type { PdvComanda, PdvTipoImpressao } from '@/types/pdv'
import { PDV_PILL } from '@/util/pdv_estilos'
import { COMANDA_STATUS_LABEL } from '@/util/pdv_labels'
import { PdvNfceChip } from './pdv_nfce_chip'

interface PdvComandaBarraAcoesProps {
  comanda: PdvComanda
  onVoltar: () => void
  onObservacoes: () => void
  onImpressao: (tipo: PdvTipoImpressao) => void
  onFinalizar: () => void
  onHistoricoNfce: () => void
}

const ITEM_MENU =
  'h-8 gap-2 rounded-md px-3 text-xs focus:bg-accent data-[disabled]:opacity-50'

export function PdvComandaBarraAcoes({
  comanda,
  onVoltar,
  onObservacoes,
  onImpressao,
  onFinalizar,
  onHistoricoNfce,
}: PdvComandaBarraAcoesProps) {
  const aberta = comanda.status === 'aberta'
  const nfce_disponivel = comanda.nfce.status === 'autorizada'

  return (
    <footer className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-4 border-t border-border bg-card px-4 py-2 text-card-foreground xl:px-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          aria-label="Voltar para seleção"
          size="sm"
          className="gap-2"
          onClick={onVoltar}
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar
        </Button>
        <div aria-hidden="true" className="h-5 w-px bg-border" />
        <div className="flex items-center gap-2.5">
          <span className="text-title-sm tabular-nums">
            Comanda {comanda.numero}
          </span>
          <Badge variant="secondary" className={PDV_PILL}>
            {COMANDA_STATUS_LABEL[comanda.status]}
          </Badge>
          <PdvNfceChip status={comanda.nfce.status} onClick={onHistoricoNfce} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="gap-2 shadow-none"
          onClick={onObservacoes}
        >
          <MessageSquareText className="size-3.5" aria-hidden="true" />
          Observações
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-2 shadow-none"
            >
              Impressão
              <ChevronUp className="size-3.5 opacity-70" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="end"
            sideOffset={8}
            className="flex w-60 flex-col gap-1 rounded-lg p-1.5 shadow-lg"
          >
            <DropdownMenuItem
              className={ITEM_MENU}
              onSelect={() => onImpressao('extrato')}
            >
              <Receipt className="size-3.5" aria-hidden="true" />
              Extrato
            </DropdownMenuItem>
            <DropdownMenuItem
              className={ITEM_MENU}
              onSelect={() => onImpressao('cozinha')}
            >
              <Utensils className="size-3.5" aria-hidden="true" />
              Cozinha
            </DropdownMenuItem>
            <DropdownMenuItem
              className={cn(ITEM_MENU, 'justify-between')}
              disabled={!nfce_disponivel}
              onSelect={() => onImpressao('nfce')}
            >
              <span className="inline-flex items-center gap-2.5">
                <FileText className="size-3.5" aria-hidden="true" />
                NFC-e
              </span>
              {!nfce_disponivel && (
                <span className="text-label-xs text-muted-foreground">
                  Indisponível
                </span>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {aberta && (
          <Button
            type="button"
            size="sm"
            className="gap-2 px-4 font-semibold"
            onClick={onFinalizar}
          >
            <Check className="size-3.5" aria-hidden="true" />
            Finalizar
          </Button>
        )}
      </div>
    </footer>
  )
}
