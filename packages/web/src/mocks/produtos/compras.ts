// MOCK: última compra de cada fornecedor, por produto.

export interface CompraMock {
  produto_id: string
  fornecedor_id: string
  operacao: string
  data_compra: string
  quantidade: number
  valor_unitario: number
  ultimo_custo_final: number
}

export const compras: CompraMock[] = [
  {
    produto_id: 'prod-104',
    fornecedor_id: 'forn-1',
    operacao: 'C-000482',
    data_compra: '2026-12-10',
    quantidade: 30,
    valor_unitario: 38,
    ultimo_custo_final: 40.5,
  },
  {
    produto_id: 'prod-104',
    fornecedor_id: 'forn-2',
    operacao: 'C-000391',
    data_compra: '2026-11-18',
    quantidade: 20,
    valor_unitario: 39.8,
    ultimo_custo_final: 42.3,
  },
  {
    produto_id: 'prod-201',
    fornecedor_id: 'forn-3',
    operacao: 'C-000517',
    data_compra: '2026-12-15',
    quantidade: 240,
    valor_unitario: 2.4,
    ultimo_custo_final: 2.7,
  },
]
