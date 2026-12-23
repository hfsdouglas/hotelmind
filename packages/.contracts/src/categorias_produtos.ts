export interface CategoriaProduto {
  id: string
  nome: string
  ativo: boolean
}

export type CategoriaProdutoInput = Omit<CategoriaProduto, 'id'>
