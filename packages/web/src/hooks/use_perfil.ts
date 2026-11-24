import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { perfilService } from '@/api/perfil.service'

export const PERFIL_QUERY_KEY = ['perfil']

export function usePerfil() {
  return useQuery({
    queryKey: PERFIL_QUERY_KEY,
    queryFn: perfilService.get,
  })
}

export function useAtualizarPerfil() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: perfilService.update,
    onSuccess: data => queryClient.setQueryData(PERFIL_QUERY_KEY, data),
  })
}
