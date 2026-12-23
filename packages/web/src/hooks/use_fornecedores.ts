import type { FornecedorInput } from '@hotelmind/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PRODUTOS_QUERY_KEY } from '@/hooks/use_produtos'
import { createFornecedor } from '@/mocks/fornecedores/http-create-fornecedor'
import { deleteFornecedor } from '@/mocks/fornecedores/http-delete-fornecedor'
import { getFornecedor } from '@/mocks/fornecedores/http-get-fornecedor'
import { listFornecedores } from '@/mocks/fornecedores/http-list-fornecedores'
import { updateFornecedor } from '@/mocks/fornecedores/http-update-fornecedor'

export const FORNECEDORES_QUERY_KEY = 'fornecedores'

export function useFornecedor(id: string | undefined) {
  return useQuery({
    queryKey: [FORNECEDORES_QUERY_KEY, 'detalhe', id],
    queryFn: () => getFornecedor(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

/** Todos os registros, para selects e nomes em listagens. */
export function useFornecedores() {
  return useQuery({
    queryKey: [FORNECEDORES_QUERY_KEY, 'opcoes'],
    queryFn: () => listFornecedores({ limite: 250 }),
  })
}

export function useCreateFornecedor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: FornecedorInput) => createFornecedor(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [FORNECEDORES_QUERY_KEY] }),
  })
}

export function useUpdateFornecedor(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: FornecedorInput) => updateFornecedor(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [FORNECEDORES_QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [PRODUTOS_QUERY_KEY] })
    },
  })
}

export function useDeleteFornecedor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteFornecedor(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [FORNECEDORES_QUERY_KEY] }),
  })
}
