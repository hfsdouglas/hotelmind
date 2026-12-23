// MOCK: regra do back-end; some daqui quando a API existir.
import type { ProdutoPreco, ProdutoPrecoInput } from '@hotelmind/contracts'
import { calcular_custo } from './calcular-custo'

export function calcular_preco(dados: ProdutoPrecoInput): ProdutoPreco {
  const custo = Math.round(calcular_custo(dados).custo_final * 100)

  let markup = dados.markup || 0
  let preco = custo + Math.round((custo * markup) / 100)
  if (dados.base_preco === 'preco_venda') {
    preco = Math.round((dados.preco_venda || 0) * 100)
    markup =
      custo > 0 ? Math.round(((preco - custo) * 10_000) / custo) / 100 : 0
  }

  const lucro = preco - custo
  const margem = preco > 0 ? Math.round((lucro * 10_000) / preco) / 100 : 0

  return {
    preco_venda: preco / 100,
    markup,
    lucro_bruto: lucro / 100,
    margem,
  }
}
