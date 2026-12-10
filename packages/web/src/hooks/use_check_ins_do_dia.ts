import type { Reserva } from '@hotelmind/contracts'
import { reservasService } from '@/api/reservas.service'
import {
  filtrar_check_ins_do_dia,
  type PaginaLocal,
  paginar_local,
  type SituacaoCheckIn,
} from '@/lib/check_in_dia'

const LIMITE_API = 250

interface UseCheckInsDoDiaParams {
  hoje: string
  busca: string
  situacao?: SituacaoCheckIn
  fichas_pendentes: boolean
  pagina: number
  limite: number
}

export type CheckInsDoDiaResultado = PaginaLocal<Reserva> & {
  total_api: number
}

export function useCheckInsDoDia({
  hoje,
  busca,
  situacao,
  fichas_pendentes,
  pagina,
  limite,
}: UseCheckInsDoDiaParams) {
  return {
    queryKey: [
      'reservas',
      'check_in_dia',
      hoje,
      busca,
      situacao,
      fichas_pendentes,
      pagina,
      limite,
    ],
    queryFn: async (): Promise<CheckInsDoDiaResultado> => {
      const resposta = await reservasService.list({
        check_in_de: hoje,
        check_in_ate: hoje,
        limite: LIMITE_API,
        busca: busca || undefined,
      })
      const filtradas = filtrar_check_ins_do_dia(resposta.data, {
        situacao,
        fichas_pendentes,
      })
      return {
        ...paginar_local(filtradas, pagina, limite),
        total_api: resposta.meta.total,
      }
    },
  }
}
