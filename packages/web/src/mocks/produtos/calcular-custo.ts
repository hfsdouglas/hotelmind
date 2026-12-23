// MOCK: regra do back-end; some daqui quando a API existir.
import type { ProdutoCusto, ProdutoCustoInput } from '@hotelmind/contracts'

function em_centavos(valor: number): number {
  return Math.round((valor || 0) * 100)
}

/**
 * ICMS, PIS e Cofins já vêm no preço: só reduzem o custo quando há crédito.
 * Os demais são cobrados por fora: somam, a menos que gerem crédito.
 */
export function calcular_custo(dados: ProdutoCustoInput): ProdutoCusto {
  const impostos = dados.impostos_compra
  const custo = em_centavos(dados.custo)
  const parcela = (imposto: string, aliquota: number) => ({
    imposto,
    aliquota: aliquota || 0,
    valor: Math.round((custo * (aliquota || 0)) / 100) / 100,
  })

  const somados = [
    parcela('ICMS-ST', impostos.icms_st),
    parcela('FCP-ST', impostos.fcp_st),
    parcela('DIFAL', impostos.difal),
    parcela('II', impostos.ii),
    parcela('Imposto Seletivo', impostos.imposto_seletivo),
  ]
  if (!impostos.credita_ipi) somados.push(parcela('IPI', impostos.ipi))
  if (!impostos.credita_cbs_ibs) {
    somados.push(parcela('CBS', impostos.cbs), parcela('IBS', impostos.ibs))
  }

  const creditados = []
  if (impostos.credita_icms) creditados.push(parcela('ICMS', impostos.icms))
  if (impostos.credita_pis_cofins) {
    creditados.push(
      parcela('PIS', impostos.pis),
      parcela('Cofins', impostos.cofins)
    )
  }

  const detalhe_impostos = somados.filter(p => p.aliquota > 0)
  const detalhe_creditos = creditados.filter(p => p.aliquota > 0)
  const soma = (parcelas: typeof somados) =>
    parcelas.reduce((total, p) => total + em_centavos(p.valor), 0)
  const total_impostos = soma(detalhe_impostos)
  const total_creditos = soma(detalhe_creditos)

  const despesas =
    em_centavos(dados.frete) +
    em_centavos(dados.seguro) +
    em_centavos(dados.outras_despesas) -
    em_centavos(dados.desconto)
  const total = custo + despesas + total_impostos - total_creditos

  return {
    detalhe_impostos,
    detalhe_creditos,
    impostos_somados: total_impostos / 100,
    creditos: total_creditos / 100,
    custo_final: Math.max(0, total) / 100,
  }
}
