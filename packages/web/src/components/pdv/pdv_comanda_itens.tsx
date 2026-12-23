import {
  QuantityStepper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@hotelmind/ui'
import { Pencil, Trash2 } from 'lucide-react'
import { formatar_brl } from '@/lib/reserva_format'
import type { PdvComandaItem } from '@/types/pdv'

interface PdvComandaItensProps {
  itens: PdvComandaItem[]
  somente_leitura: boolean
  atualizando: boolean
  onQuantidade: (item: PdvComandaItem, quantidade: number) => void
  onEditar: (item: PdvComandaItem) => void
  onRemover: (item: PdvComandaItem) => void
}

function detalhe(item: PdvComandaItem): string {
  const partes = [
    ...item.adicionais.map(a => `+ ${a.nome}`),
    item.observacao || null,
  ].filter(Boolean)
  return partes.length > 0 ? partes.join(' · ') : 'Sem observações'
}

export function PdvComandaItens({
  itens,
  somente_leitura,
  atualizando,
  onQuantidade,
  onEditar,
  onRemover,
}: PdvComandaItensProps) {
  return (
    <section
      aria-label="Itens da comanda"
      aria-busy={atualizando}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border/70 bg-card"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-3 py-2.5">
        <h2 className="text-title-sm">Itens lançados</h2>
        <span className="text-body-sm tabular-nums text-muted-foreground">
          {itens.length} {itens.length === 1 ? 'item' : 'itens'}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {itens.length === 0 ? (
          <p className="p-8 text-center text-body-md text-muted-foreground">
            Nenhum item lançado. Escolha um item do cardápio para começar.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/70 bg-muted/50 shadow-none hover:bg-muted/50">
                <TableHead className="h-auto px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground bg-muted/50 shadow-[inset_0_-1px_0_0_var(--border)]">
                  Item
                </TableHead>
                <TableHead className="h-auto px-2 py-2 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground bg-muted/50 shadow-[inset_0_-1px_0_0_var(--border)]">
                  Qtd.
                </TableHead>
                <TableHead className="h-auto px-2 py-2 text-right text-[11px] font-medium uppercase tracking-wide text-muted-foreground bg-muted/50 shadow-[inset_0_-1px_0_0_var(--border)]">
                  Unitário
                </TableHead>
                <TableHead className="h-auto px-3 py-2 text-right text-[11px] font-medium uppercase tracking-wide text-muted-foreground bg-muted/50 shadow-[inset_0_-1px_0_0_var(--border)]">
                  Subtotal
                </TableHead>
                <TableHead className="h-auto px-2 py-2 text-right text-[11px] font-medium uppercase tracking-wide text-muted-foreground bg-muted/50 shadow-[inset_0_-1px_0_0_var(--border)]">
                  Ação
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {itens.map(item => (
                <TableRow
                  key={item.id}
                  className="border-b border-border/50 hover:bg-table-row-hover"
                >
                  <TableCell className="px-3 py-2">
                    <p className="text-label-lg">{item.nome}</p>
                    <p className="text-body-sm text-muted-foreground">
                      {detalhe(item)}
                    </p>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-center">
                    {somente_leitura ? (
                      <span className="text-body-md">{item.quantidade}</span>
                    ) : (
                      <QuantityStepper
                        className="w-full"
                        value={item.quantidade}
                        disabled={atualizando}
                        onValueChange={quantidade =>
                          onQuantidade(item, quantidade)
                        }
                      />
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap px-2 py-2 text-right text-body-sm tabular-nums text-muted-foreground">
                    {formatar_brl(item.preco_unitario)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap px-3 py-2 text-right text-body-md font-medium tabular-nums">
                    {formatar_brl(item.subtotal)}
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right">
                    {!somente_leitura && (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label={`Personalizar ${item.nome}`}
                          title="Adicionais e observações do item"
                          onClick={() => onEditar(item)}
                          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Remover item"
                          onClick={() => onRemover(item)}
                          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </section>
  )
}
