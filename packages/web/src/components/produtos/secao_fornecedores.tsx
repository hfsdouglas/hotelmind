import type { ProdutoFornecedor } from '@hotelmind/contracts'
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@hotelmind/ui'
import { Eye } from 'lucide-react'
import { useState } from 'react'
import { format_cents_to_currency } from '@/hooks/use_currency_mask'
import { useFornecedoresProduto } from '@/hooks/use_produtos'
import { ModalUltimaCompra } from './modal_ultima_compra'
import { Secao } from './produto_campos'

/** Somente leitura: vem das compras do produto. */
export function SecaoFornecedores({ produto_id }: { produto_id?: string }) {
  const { data: fornecedores = [] } = useFornecedoresProduto(produto_id)
  const [compra_aberta, set_compra_aberta] = useState<ProdutoFornecedor | null>(
    null
  )

  return (
    <Secao titulo="Fornecedores">
      <div className="md:col-span-4">
        {fornecedores.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma compra registrada para este produto.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-full">Fornecedor</TableHead>
                <TableHead className="whitespace-nowrap text-right">
                  Operação
                </TableHead>
                <TableHead className="whitespace-nowrap pl-8 text-right">
                  Últ. Custo Final
                </TableHead>
                <TableHead>
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fornecedores.map(fornecedor => (
                <TableRow key={fornecedor.id}>
                  <TableCell>{fornecedor.nome}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {fornecedor.operacao}
                  </TableCell>
                  <TableCell className="text-right">
                    {format_cents_to_currency(
                      fornecedor.ultimo_custo_final * 100
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Abrir compra ${fornecedor.operacao}`}
                      onClick={() => set_compra_aberta(fornecedor)}
                    >
                      <Eye className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <ModalUltimaCompra
          fornecedor={compra_aberta}
          onClose={() => set_compra_aberta(null)}
        />
      </div>
    </Secao>
  )
}
