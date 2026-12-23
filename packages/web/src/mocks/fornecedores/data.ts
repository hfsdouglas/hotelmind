import type { Fornecedor, FornecedorInput } from '@hotelmind/contracts'

// MOCK: dados de um único hotel, alterados em memória pelas requisições.

export const fornecedores: Fornecedor[] = [
  {
    id: 'forn-1',
    nome: 'Frigorífico Serra Azul',
    cnpj: '12345678000190',
    telefone: '(41) 3322-1100',
    email: 'vendas@serraazul.example',
    ativo: true,
  },
  {
    id: 'forn-2',
    nome: 'Distribuidora Bom Sabor',
    cnpj: '23456789000101',
    telefone: '(41) 3244-5566',
    email: 'pedidos@bomsabor.example',
    ativo: true,
  },
  {
    id: 'forn-3',
    nome: 'Bebidas Litoral',
    cnpj: '34567890000112',
    telefone: '(41) 3455-7788',
    email: 'comercial@litoral.example',
    ativo: true,
  },
]

export function validar_fornecedor(input: FornecedorInput, id?: string): void {
  const repetido = fornecedores.some(
    f => f.id !== id && !!input.cnpj && f.cnpj === input.cnpj
  )
  if (repetido) throw new Error('Já existe um fornecedor com este CNPJ.')
}
