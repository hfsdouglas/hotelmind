import type { CategoriaProdutoInput } from '@hotelmind/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createCategoriaProduto } from '@/mocks/categorias_produtos/http-create-categoria-produto'
import { deleteCategoriaProduto } from '@/mocks/categorias_produtos/http-delete-categoria-produto'
import { getCategoriaProduto } from '@/mocks/categorias_produtos/http-get-categoria-produto'
import { listCategoriasProdutos } from '@/mocks/categorias_produtos/http-list-categorias-produtos'
import { updateCategoriaProduto } from '@/mocks/categorias_produtos/http-update-categoria-produto'

export const CATEGORIAS_PRODUTOS_QUERY_KEY = 'categorias_produtos'

export function useCategoriaProduto(id: string | undefined) {
  return useQuery({
    queryKey: [CATEGORIAS_PRODUTOS_QUERY_KEY, 'detalhe', id],
    queryFn: () => getCategoriaProduto(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

/** Todos os registros, para selects e nomes em listagens. */
export function useCategoriasProdutos() {
  return useQuery({
    queryKey: [CATEGORIAS_PRODUTOS_QUERY_KEY, 'opcoes'],
    queryFn: () => listCategoriasProdutos({ limite: 250 }),
  })
}

export function useCreateCategoriaProduto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CategoriaProdutoInput) => createCategoriaProduto(input),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [CATEGORIAS_PRODUTOS_QUERY_KEY],
      }),
  })
}

export function useUpdateCategoriaProduto(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CategoriaProdutoInput) =>
      updateCategoriaProduto(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [CATEGORIAS_PRODUTOS_QUERY_KEY],
      }),
  })
}

export function useDeleteCategoriaProduto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteCategoriaProduto(id),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [CATEGORIAS_PRODUTOS_QUERY_KEY],
      }),
  })
}
