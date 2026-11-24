import type { Orcamento } from '@hotelmind/contracts'
import { useQuery } from '@tanstack/react-query'
import { reservasService } from '@/api/reservas.service'

export function useQuartosDisponiveisOrcamento(orcamento: Orcamento | null) {
  return useQuery({
    queryKey: ['orcamentos', orcamento?.id, 'quartos-disponiveis'],
    enabled: orcamento !== null,
    queryFn: async () => {
      if (!orcamento) return []
      const disponiveis = await reservasService.disponibilidade({
        check_in: orcamento.check_in,
        check_out: orcamento.check_out,
        regime_alimentacao_id: orcamento.regime_alimentacao_id,
        pessoas: orcamento.quantidade_adultos + orcamento.quantidade_criancas,
        parceiro_id: orcamento.parceiro_id,
      })
      return disponiveis.filter(
        quarto => quarto.categoria_id === orcamento.categoria_quarto_id
      )
    },
  })
}
