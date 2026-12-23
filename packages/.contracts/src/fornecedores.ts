export interface Fornecedor {
  id: string
  nome: string
  /** Somente letras e números; vazio quando não informado. */
  cnpj: string
  telefone: string
  email: string
  ativo: boolean
}

export type FornecedorInput = Omit<Fornecedor, 'id'>
