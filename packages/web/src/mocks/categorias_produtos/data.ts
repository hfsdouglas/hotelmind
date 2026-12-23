import type {
  CategoriaProduto,
  CategoriaProdutoInput,
} from '@hotelmind/contracts'

// MOCK: dados de um único hotel, alterados em memória pelas requisições.

export const categorias_produtos: CategoriaProduto[] = [
  { id: 'cat-prato', nome: 'Prato', ativo: true },
  { id: 'cat-bebida', nome: 'Bebida', ativo: true },
  { id: 'cat-sobremesa', nome: 'Sobremesa', ativo: true },
]

export function validar_categoria(
  input: CategoriaProdutoInput,
  id?: string
): void {
  const nome = input.nome.toLowerCase()
  const repetida = categorias_produtos.some(
    c => c.id !== id && c.nome.toLowerCase() === nome
  )
  if (repetida) throw new Error('Já existe uma categoria com este nome.')
}
