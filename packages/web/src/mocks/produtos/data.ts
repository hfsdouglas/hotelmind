import type { Produto } from '@hotelmind/contracts'
import {
  IMPOSTOS_COMPRA_PADRAO,
  IMPOSTOS_VENDA_PADRAO,
} from '@/schemas/produtos/produto_schema'
import { calcular_custo } from './calcular-custo'
import { calcular_preco } from './calcular-preco'

// MOCK: dados de um único hotel, alterados em memória pelas requisições.

function produto(
  sku: string,
  nome: string,
  categoria: 'prato' | 'bebida' | 'sobremesa',
  custo: number,
  frete: number
): Produto {
  const custos = {
    custo,
    frete,
    seguro: 0,
    outras_despesas: 0,
    desconto: 0,
    impostos_compra: { ...IMPOSTOS_COMPRA_PADRAO },
  }
  return {
    id: `prod-${sku}`,
    sku,
    nome,
    categoria_id: `cat-${categoria}`,
    unidade_id: 'un-un',
    ...custos,
    custo_final: calcular_custo(custos).custo_final,
    markup: 200,
    preco_venda: calcular_preco({
      ...custos,
      markup: 200,
      preco_venda: 0,
      base_preco: 'markup',
    }).preco_venda,
    base_preco: 'markup',
    impostos_venda: { ...IMPOSTOS_VENDA_PADRAO },
    descricao: null,
    producao_propria: categoria !== 'bebida',
    ativo: true,
  }
}

export const produtos: Produto[] = [
  produto('104', 'Filé Mignon ao Molho Madeira', 'prato', 38, 2.5),
  produto('108', 'Salmão Grelhado c/ Legumes', 'prato', 34, 3),
  produto('112', 'Risoto de Funghi Porcini', 'prato', 22, 1.8),
  produto('201', 'Água Mineral c/ Gás 500ml', 'bebida', 2.4, 0.3),
  produto('205', 'Vinho Tinto Malbec (Taça)', 'bebida', 14, 1.2),
  produto('302', 'Pudim de Leite Condensado', 'sobremesa', 6.5, 0.5),
]

export function validar_sku_livre(sku: string, id?: string): void {
  const repetido = produtos.some(p => p.sku === sku && p.id !== id)
  if (repetido) throw new Error('Já existe um produto com este SKU.')
}
