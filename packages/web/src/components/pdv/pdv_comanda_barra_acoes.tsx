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
    <footer className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-4 border-t border-primary-deeper bg-primary px-4 text-primary-foreground dark:bg-primary-deep py-2 xl:px-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          aria-label="Voltar para seleção"
          size="sm"
          className="gap-2 border-transparent bg-transparent text-primary-foreground shadow-none hover:bg-primary-foreground/10 hover:text-primary-foreground focus-visible:ring-primary-foreground"
          onClick={onVoltar}
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar
        </Button>
        <div aria-hidden="true" className="h-5 w-px bg-primary-foreground/30" />
        <div className="flex items-center gap-2.5">
          <span className="text-title-sm">Comanda {comanda.numero}</span>
          <Badge
            variant="outline"
            className={cn(
              PDV_PILL,
              'border-primary-foreground/30 bg-primary-foreground/15 text-primary-foreground'
            )}
          >
            {COMANDA_STATUS_LABEL[comanda.status]}
          </Badge>
          <PdvNfceChip status={comanda.nfce.status} onClick={onHistoricoNfce} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2 border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground shadow-none hover:bg-primary-foreground/20 hover:text-primary-foreground focus-visible:ring-primary-foreground"
          onClick={onObservacoes}
        >
          <MessageSquareText className="size-3.5" aria-hidden="true" />
          Observações
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2 border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground shadow-none hover:bg-primary-foreground/20 hover:text-primary-foreground focus-visible:ring-primary-foreground"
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
            className="gap-2 bg-card font-semibold text-primary-text shadow-md hover:bg-card/90 focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary disabled:bg-primary-foreground/20 disabled:text-primary-foreground/60 dark:bg-brand-accent-on-primary dark:text-primary-deeper dark:hover:bg-brand-accent-on-primary/90 dark:focus-visible:ring-offset-primary-deep"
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
