/** Alíquotas em % sobre o valor de compra e quais geram crédito. */
export interface ProdutoImpostosCompra {
  icms: number
  icms_st: number
  fcp_st: number
  difal: number
  ipi: number
  pis: number
  cofins: number
  ii: number
  cbs: number
  ibs: number
  imposto_seletivo: number
  credita_icms: boolean
  credita_ipi: boolean
  credita_pis_cofins: boolean
  credita_cbs_ibs: boolean
}

/** Classificação fiscal e alíquotas (%) usadas na nota de venda. */
export interface ProdutoImpostosVenda {
  ncm: string
  cest: string
  cfop: string
  /** Origem da mercadoria (0 a 8). */
  origem: string
  /** CST (regime normal) ou CSOSN (Simples Nacional). */
  cst_icms: string
  icms: number
  fcp: number
  cst_pis_cofins: string
  pis: number
  cofins: number
  /** CST e classificação tributária do IBS e da CBS. */
  cst_ibs_cbs: string
  c_class_trib: string
  ibs_uf: number
  ibs_mun: number
  /** Redução da alíquota (%), conforme a classificação. */
  reducao_ibs: number
  cbs: number
  reducao_cbs: number
  /** Percentual do imposto com pagamento adiado. */
  diferimento_ibs_uf: number
  diferimento_ibs_mun: number
  diferimento_cbs: number
  imposto_seletivo: number
}

export interface Produto {
  id: string
  sku: string
  nome: string
  categoria_id: string
  unidade_id: string
  impostos_compra: ProdutoImpostosCompra
  /** Valores em reais. */
  custo: number
  frete: number
  seguro: number
  outras_despesas: number
  desconto: number
  /** Custo com despesas e impostos, menos créditos; calculado no back-end. */
  custo_final: number
  impostos_venda: ProdutoImpostosVenda
  /** Percentual sobre o custo final. */
  markup: number
  preco_venda: number
  /** O que fica fixo quando o custo muda; o back-end calcula o outro. */
  base_preco: 'markup' | 'preco_venda'
  descricao: string | null
  /** Produzido na própria casa. */
  producao_propria: boolean
  ativo: boolean
}

export type ProdutoInput = Omit<Produto, 'id' | 'custo_final'>

/** Dados que entram no cálculo do custo. */
export type ProdutoCustoInput = Pick<
  ProdutoInput,
  | 'custo'
  | 'frete'
  | 'seguro'
  | 'outras_despesas'
  | 'desconto'
  | 'impostos_compra'
>

/** Uma parcela do cálculo: alíquota (%) sobre o valor de compra. */
export interface ProdutoCustoParcela {
  imposto: string
  aliquota: number
  valor: number
}

export interface ProdutoCusto {
  detalhe_impostos: ProdutoCustoParcela[]
  detalhe_creditos: ProdutoCustoParcela[]
  impostos_somados: number
  creditos: number
  custo_final: number
}

export type ProdutoAliquotasInput = Pick<
  ProdutoImpostosVenda,
  'ibs_uf' | 'ibs_mun' | 'reducao_ibs' | 'cbs' | 'reducao_cbs'
>

/** Alíquotas (%) já com a redução aplicada. */
export interface ProdutoAliquotasEfetivas {
  ibs_uf: number
  ibs_mun: number
  cbs: number
}

export type ProdutoPrecoInput = ProdutoCustoInput &
  Pick<ProdutoInput, 'markup' | 'preco_venda' | 'base_preco'>

export interface ProdutoPreco {
  preco_venda: number
  markup: number
  lucro_bruto: number
  /** Lucro bruto sobre o preço de venda (%). */
  margem: number
}

/** Fornecedor de um produto, com os dados da compra mais recente. */
export interface ProdutoFornecedor {
  id: string
  nome: string
  operacao: string
  /** Data da última compra (AAAA-MM-DD). */
  data_compra: string
  quantidade: number
  valor_unitario: number
  ultimo_custo_final: number
}
