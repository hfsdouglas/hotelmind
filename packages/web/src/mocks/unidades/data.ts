import type { Unidade, UnidadeInput } from '@hotelmind/contracts'

// MOCK: dados de um único hotel, alterados em memória pelas requisições.

export const unidades: Unidade[] = [
  { id: 'un-un', sigla: 'UN', nome: 'Unidade', ativo: true },
  { id: 'un-porcao', sigla: 'PORCAO', nome: 'Porção', ativo: true },
  { id: 'un-kg', sigla: 'KG', nome: 'Quilograma', ativo: true },
  { id: 'un-l', sigla: 'L', nome: 'Litro', ativo: true },
]

export function validar_unidade(input: UnidadeInput, id?: string): void {
  const repetida = unidades.some(u => u.id !== id && u.sigla === input.sigla)
  if (repetida) throw new Error('Já existe uma unidade com esta sigla.')
}
