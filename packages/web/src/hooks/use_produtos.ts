import type {
  ProdutoAliquotasInput,
  ProdutoCustoInput,
  ProdutoInput,
  ProdutoPrecoInput,
} from '@hotelmind/contracts'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { calculateAliquotas } from '@/mocks/produtos/http-calculate-aliquotas'
import { calculateCusto } from '@/mocks/produtos/http-calculate-custo'
import { calculatePreco } from '@/mocks/produtos/http-calculate-preco'
import { createProduto } from '@/mocks/produtos/http-create-produto'
import { getProduto } from '@/mocks/produtos/http-get-produto'
import { listFornecedores } from '@/mocks/produtos/http-list-fornecedores'
import { updateProduto } from '@/mocks/produtos/http-update-produto'

export const PRODUTOS_QUERY_KEY = 'produtos'

export function useProduto(id: string | undefined) {
  return useQuery({
    queryKey: [PRODUTOS_QUERY_KEY, 'detalhe', id],
    queryFn: () => getProduto(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

/** Custo calculado pelo back-end enquanto o formulário é preenchido. */
export function useCustoProduto(input: ProdutoCustoInput) {
  return useQuery({
    queryKey: [PRODUTOS_QUERY_KEY, 'custo', input],
    queryFn: () => calculateCusto(input),
    placeholderData: keepPreviousData,
  })
}

export function useAliquotasEfetivas(input: ProdutoAliquotasInput) {
  return useQuery({
    queryKey: [PRODUTOS_QUERY_KEY, 'aliquotas', input],
    queryFn: () => calculateAliquotas(input),
    placeholderData: keepPreviousData,
  })
}

export function usePrecoProduto(input: ProdutoPrecoInput) {
  return useQuery({
    queryKey: [PRODUTOS_QUERY_KEY, 'preco', input],
    queryFn: () => calculatePreco(input),
    placeholderData: keepPreviousData,
  })
}

export function useFornecedoresProduto(produto_id: string | undefined) {
  return useQuery({
    queryKey: [PRODUTOS_QUERY_KEY, 'fornecedores', produto_id],
    queryFn: () => listFornecedores(produto_id ?? ''),
    enabled: !!produto_id,
  })
}

export function useCreateProduto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProdutoInput) => createProduto(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [PRODUTOS_QUERY_KEY] }),
  })
}

export function useUpdateProduto(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProdutoInput) => updateProduto(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [PRODUTOS_QUERY_KEY] }),
  })
}
