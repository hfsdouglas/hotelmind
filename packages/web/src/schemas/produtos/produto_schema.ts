import type {
  ProdutoImpostosCompra,
  ProdutoImpostosVenda,
} from '@hotelmind/contracts'
import { z } from 'zod'

export const ORIGEM_LABEL: Record<string, string> = {
  '0': '0 - Nacional',
  '1': '1 - Estrangeira, importação direta',
  '2': '2 - Estrangeira, comprada no mercado interno',
  '3': '3 - Nacional, conteúdo importado acima de 40%',
  '4': '4 - Nacional, processo produtivo básico',
  '5': '5 - Nacional, conteúdo importado até 40%',
  '6': '6 - Estrangeira, importação direta sem similar',
  '7': '7 - Estrangeira, mercado interno sem similar',
  '8': '8 - Nacional, conteúdo importado acima de 70%',
}

/** CFOPs aceitos em item de NFC-e (mesma lista do invoicy_api). */
export const CFOP_LABEL: Record<string, string> = {
  '5101': '5101 - Venda de produção do estabelecimento',
  '5102': '5102 - Venda de mercadoria adquirida de terceiros',
  '5103': '5103 - Venda de produção fora do estabelecimento',
  '5104': '5104 - Venda de mercadoria fora do estabelecimento',
  '5115': '5115 - Venda de mercadoria recebida em consignação',
  '5405': '5405 - Venda com ICMS-ST já retido (substituído)',
  '5656': '5656 - Venda de combustível ou lubrificante de terceiros',
  '5667': '5667 - Venda de combustível a consumidor de outro estado',
}

export const IMPOSTOS_COMPRA_PADRAO: ProdutoImpostosCompra = {
  icms: 0,
  icms_st: 0,
  fcp_st: 0,
  difal: 0,
  ipi: 0,
  pis: 0,
  cofins: 0,
  ii: 0,
  cbs: 0,
  ibs: 0,
  imposto_seletivo: 0,
  credita_icms: false,
  credita_ipi: false,
  credita_pis_cofins: false,
  credita_cbs_ibs: false,
}

export const IMPOSTOS_VENDA_PADRAO: ProdutoImpostosVenda = {
  ncm: '',
  cest: '',
  cfop: '',
  origem: '0',
  cst_icms: '',
  icms: 0,
  fcp: 0,
  cst_pis_cofins: '',
  pis: 0,
  cofins: 0,
  cst_ibs_cbs: '',
  c_class_trib: '',
  ibs_uf: 0,
  ibs_mun: 0,
  reducao_ibs: 0,
  cbs: 0,
  reducao_cbs: 0,
  diferimento_ibs_uf: 0,
  diferimento_ibs_mun: 0,
  diferimento_cbs: 0,
  imposto_seletivo: 0,
}

const aliquota = z
  .number()
  .min(0, 'Não pode ser negativa.')
  .max(100, 'Máximo de 100%.')

const valor = z.number().min(0)

/** Código fiscal opcional: vazio ou só dígitos, no tamanho esperado. */
function codigo_fiscal(tamanho: RegExp, mensagem: string) {
  return z
    .string()
    .trim()
    .refine(v => v === '' || tamanho.test(v), mensagem)
}

export const produtoSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, 'O SKU é obrigatório.')
    .max(20, 'O SKU deve ter no máximo 20 caracteres.'),
  nome: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório.')
    .max(120, 'O nome deve ter no máximo 120 caracteres.'),
  categoria_id: z.string().min(1, 'Selecione a categoria.'),
  unidade_id: z.string().min(1, 'Selecione a unidade.'),
  impostos_compra: z.object({
    icms: aliquota,
    icms_st: aliquota,
    fcp_st: aliquota,
    difal: aliquota,
    ipi: aliquota,
    pis: aliquota,
    cofins: aliquota,
    ii: aliquota,
    cbs: aliquota,
    ibs: aliquota,
    imposto_seletivo: aliquota,
    credita_icms: z.boolean(),
    credita_ipi: z.boolean(),
    credita_pis_cofins: z.boolean(),
    credita_cbs_ibs: z.boolean(),
  }),
  custo: z.number().positive('Informe o custo.'),
  frete: valor,
  seguro: valor,
  outras_despesas: valor,
  desconto: valor,
  impostos_venda: z.object({
    ncm: codigo_fiscal(/^\d{8}$/, 'O NCM tem 8 dígitos.'),
    cest: codigo_fiscal(/^\d{7}$/, 'O CEST tem 7 dígitos.'),
    cfop: z
      .string()
      .refine(v => v === '' || v in CFOP_LABEL, 'CFOP não aceito na NFC-e.'),
    origem: z.string(),
    cst_icms: codigo_fiscal(/^\d{2,3}$/, 'Use 2 ou 3 dígitos.'),
    icms: aliquota,
    fcp: aliquota,
    cst_pis_cofins: codigo_fiscal(/^\d{2}$/, 'Use 2 dígitos.'),
    pis: aliquota,
    cofins: aliquota,
    cst_ibs_cbs: codigo_fiscal(/^\d{3}$/, 'Use 3 dígitos.'),
    c_class_trib: codigo_fiscal(/^\d{6}$/, 'O cClassTrib tem 6 dígitos.'),
    ibs_uf: aliquota,
    ibs_mun: aliquota,
    reducao_ibs: aliquota,
    cbs: aliquota,
    reducao_cbs: aliquota,
    diferimento_ibs_uf: aliquota,
    diferimento_ibs_mun: aliquota,
    diferimento_cbs: aliquota,
    imposto_seletivo: aliquota,
  }),
  // negativo quando o preço digitado fica abaixo do custo
  markup: z.number().min(-100),
  preco_venda: valor,
  base_preco: z.enum(['markup', 'preco_venda']),
  descricao: z.string().trim().max(500),
  producao_propria: z.boolean(),
  ativo: z.boolean(),
})

export type ProdutoFormData = z.infer<typeof produtoSchema>
