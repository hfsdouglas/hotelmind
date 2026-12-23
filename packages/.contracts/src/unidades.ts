export interface Unidade {
  id: string
  sigla: string
  nome: string
  ativo: boolean
}

export type UnidadeInput = Omit<Unidade, 'id'>
