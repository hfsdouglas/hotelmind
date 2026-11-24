import type { ConverterOrcamentoPayload } from '@hotelmind/contracts'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { orcamentosService } from '@/api/orcamentos.service'

export interface ConverterOrcamentoVariables extends ConverterOrcamentoPayload {
  id: string
}

export function useConverterOrcamento() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...payload }: ConverterOrcamentoVariables) =>
      orcamentosService.converter(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orcamentos'] })
      queryClient.invalidateQueries({ queryKey: ['reservas'] })
    },
  })
}
