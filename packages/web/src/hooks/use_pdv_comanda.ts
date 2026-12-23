import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelNfce } from '@/mocks/pdv/http-cancel-nfce'
import {
  type CreateComandaInput,
  createComanda,
} from '@/mocks/pdv/http-create-comanda'
import {
  type CreateComandaItemInput,
  createComandaItem,
} from '@/mocks/pdv/http-create-comanda-item'
import {
  type DeleteComandaItemInput,
  deleteComandaItem,
} from '@/mocks/pdv/http-delete-comanda-item'
import {
  type FinalizeComandaInput,
  finalizeComanda,
} from '@/mocks/pdv/http-finalize-comanda'
import { getComanda } from '@/mocks/pdv/http-get-comanda'
import { listOperadores } from '@/mocks/pdv/http-list-operadores'
import { printComanda } from '@/mocks/pdv/http-print-comanda'
import { resendNfce } from '@/mocks/pdv/http-resend-nfce'
import {
  type UpdateComandaInput,
  updateComanda,
} from '@/mocks/pdv/http-update-comanda'
import {
  type UpdateComandaItemInput,
  updateComandaItem,
} from '@/mocks/pdv/http-update-comanda-item'
import type { PdvComanda, PdvTipoImpressao } from '@/types/pdv'
import { PDV_QUERY_KEY } from './use_pdv_estacoes'

/** Message of a failed request (API error body, or the mock `Error`). */
export function pdv_error_message(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message
  if (typeof message === 'string' && message) return message
  if (error instanceof Error && error.message) return error.message
  return fallback
}

function comanda_key(id: string | undefined) {
  return [PDV_QUERY_KEY, 'comanda', id]
}

export function usePdvComanda(id: string | undefined) {
  return useQuery({
    queryKey: comanda_key(id),
    queryFn: () => getComanda(id as string),
    enabled: Boolean(id),
    retry: false,
  })
}

export function usePdvOperadores() {
  return useQuery({
    queryKey: [PDV_QUERY_KEY, 'operadores'],
    queryFn: () => listOperadores(),
    select: pagina => pagina.data,
    staleTime: 5 * 60_000,
  })
}

/** Stores the returned comanda and refreshes the station map status. */
function useAplicarComanda() {
  const queryClient = useQueryClient()
  return (comanda: PdvComanda) => {
    queryClient.setQueryData(comanda_key(comanda.id), comanda)
    queryClient.invalidateQueries({ queryKey: [PDV_QUERY_KEY, 'estacao'] })
    queryClient.invalidateQueries({ queryKey: [PDV_QUERY_KEY, 'comandas'] })
    queryClient.invalidateQueries({
      queryKey: [PDV_QUERY_KEY, 'impressao', comanda.id],
    })
  }
}

export function useAbrirComanda() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (input: CreateComandaInput) => createComanda(input),
    onSuccess: aplicar,
  })
}

export function useAdicionarItemComanda() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (input: CreateComandaItemInput) => createComandaItem(input),
    onSuccess: aplicar,
  })
}

export function useAtualizarItemComanda() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (input: UpdateComandaItemInput) => updateComandaItem(input),
    onSuccess: aplicar,
  })
}

export function useRemoverItemComanda() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (input: DeleteComandaItemInput) => deleteComandaItem(input),
    onSuccess: aplicar,
  })
}

export function useAtualizarComanda() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (input: UpdateComandaInput) => updateComanda(input),
    onSuccess: aplicar,
  })
}

export function useFinalizarComanda() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (input: FinalizeComandaInput) => finalizeComanda(input),
    onSuccess: aplicar,
  })
}

export function useReenviarNfce() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (id: string) => resendNfce(id),
    onSuccess: aplicar,
  })
}

export function useCancelarNfce() {
  const aplicar = useAplicarComanda()
  return useMutation({
    mutationFn: (id: string) => cancelNfce(id),
    onSuccess: aplicar,
  })
}

export function usePdvImpressao(comanda_id: string, tipo: PdvTipoImpressao) {
  return useQuery({
    queryKey: [PDV_QUERY_KEY, 'impressao', comanda_id, tipo],
    queryFn: () => printComanda({ comanda_id, tipo }),
    retry: false,
  })
}
