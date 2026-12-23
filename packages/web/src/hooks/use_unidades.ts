import type { UnidadeInput } from '@hotelmind/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createUnidade } from '@/mocks/unidades/http-create-unidade'
import { deleteUnidade } from '@/mocks/unidades/http-delete-unidade'
import { getUnidade } from '@/mocks/unidades/http-get-unidade'
import { listUnidades } from '@/mocks/unidades/http-list-unidades'
import { updateUnidade } from '@/mocks/unidades/http-update-unidade'

export const UNIDADES_QUERY_KEY = 'unidades'

export function useUnidade(id: string | undefined) {
  return useQuery({
    queryKey: [UNIDADES_QUERY_KEY, 'detalhe', id],
    queryFn: () => getUnidade(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

/** Todos os registros, para selects e nomes em listagens. */
export function useUnidades() {
  return useQuery({
    queryKey: [UNIDADES_QUERY_KEY, 'opcoes'],
    queryFn: () => listUnidades({ limite: 250 }),
  })
}

export function useCreateUnidade() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UnidadeInput) => createUnidade(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [UNIDADES_QUERY_KEY] }),
  })
}

export function useUpdateUnidade(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UnidadeInput) => updateUnidade(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [UNIDADES_QUERY_KEY] }),
  })
}

export function useDeleteUnidade() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteUnidade(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [UNIDADES_QUERY_KEY] }),
  })
}
