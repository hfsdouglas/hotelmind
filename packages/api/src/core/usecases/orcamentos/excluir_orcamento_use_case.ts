import {
  OrcamentoConvertidoError,
  OrcamentoNotFoundError,
} from '@/core/errors/orcamento_errors'
import type { IOrcamentoRepository } from '@/core/repositories/orcamentos/orcamento_repository'

export interface ExcluirOrcamentoInput {
  id: string
  hotel_id: string
}

export class ExcluirOrcamentoUseCase {
  constructor(private readonly orcamentos: IOrcamentoRepository) {}

  async execute(input: ExcluirOrcamentoInput): Promise<void> {
    const existing = await this.orcamentos.find_by_id(input.id, input.hotel_id)
    if (!existing) {
      throw new OrcamentoNotFoundError()
    }
    if (existing.esta_convertido) {
      const codigo = existing.reserva?.codigo
      throw new OrcamentoConvertidoError(
        codigo
          ? `Este orçamento foi convertido na reserva ${codigo} e não pode ser excluído.`
          : 'Este orçamento foi convertido em reserva e não pode ser excluído.'
      )
    }
    await this.orcamentos.delete(input.id, input.hotel_id)
  }
}
