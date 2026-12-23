import type { ProdutoFornecedor } from '@hotelmind/contracts'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@hotelmind/ui'
import { format_cents_to_currency } from '@/hooks/use_currency_mask'

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd className="text-right font-medium">{valor}</dd>
    </div>
  )
}

interface ModalUltimaCompraProps {
  /** Fornecedor cuja compra está aberta; nulo mantém o modal fechado. */
  fornecedor: ProdutoFornecedor | null
  onClose: () => void
}

export function ModalUltimaCompra({
  fornecedor,
  onClose,
}: ModalUltimaCompraProps) {
  return (
    <Dialog open={!!fornecedor} onOpenChange={aberto => !aberto && onClose()}>
      <DialogContent>
        {fornecedor && (
          <>
            <DialogHeader>
              <DialogTitle>Compra {fornecedor.operacao}</DialogTitle>
            </DialogHeader>
            <dl className="flex flex-col gap-2 text-sm">
              <Linha rotulo="Fornecedor" valor={fornecedor.nome} />
              <Linha
                rotulo="Data"
                valor={fornecedor.data_compra.split('-').reverse().join('/')}
              />
              <Linha
                rotulo="Quantidade"
                valor={fornecedor.quantidade.toLocaleString('pt-BR')}
              />
              <Linha
                rotulo="Valor unitário"
                valor={format_cents_to_currency(
                  fornecedor.valor_unitario * 100
                )}
              />
              <Linha
                rotulo="Custo final unitário"
                valor={format_cents_to_currency(
                  fornecedor.ultimo_custo_final * 100
                )}
              />
            </dl>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
