import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { reservasService } from '@/api/reservas.service'
import { useHotelConfiguracao } from '@/hooks/use_hotel_configuracao'
import {
  montar_fichas_impressao,
  nome_exibicao_hotel,
} from '@/lib/fnrh_impressao'
import type { EstadoFichasImpressao } from '@/types/fnrh_impressao'

const HTTP_NOT_FOUND = 404

export function useFichasFnrhImpressao(
  reserva_id: string
): EstadoFichasImpressao {
  const reserva = useQuery({
    queryKey: ['reserva', reserva_id],
    queryFn: () => reservasService.get(reserva_id),
    retry: false,
  })
  const configuracao = useHotelConfiguracao()

  if (reserva.isError) {
    const nao_encontrada =
      isAxiosError(reserva.error) &&
      reserva.error.response?.status === HTTP_NOT_FOUND
    return { tipo: nao_encontrada ? 'nao_encontrada' : 'erro' }
  }
  if (!reserva.data || configuracao.isLoading) return { tipo: 'carregando' }

  const fichas = montar_fichas_impressao(reserva.data)
  if (fichas.length === 0) return { tipo: 'sem_fichas' }

  const config = configuracao.data ?? null
  return {
    tipo: 'pronta',
    reserva_codigo: reserva.data.codigo,
    fichas,
    logo_src: config?.tema?.logo_principal?.trim() || null,
    nome_hotel: nome_exibicao_hotel(config),
  }
}
