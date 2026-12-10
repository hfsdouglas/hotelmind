import { randomBytes } from 'node:crypto'
import type { DiariaReserva } from '@hotelmind/contracts'
import { Reserva } from '@/core/entities/reserva'
import { normalize_valor_diaria } from '@/core/entities/tarifario'
import {
  OrcamentoNaoConversivelError,
  OrcamentoNotFoundError,
  OrcamentoValidationError,
} from '@/core/errors/orcamento_errors'
import {
  ReservaConflitoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import type { IHospedeRepository } from '@/core/repositories/hospedes/hospede.repository'
import type { IOrcamentoRepository } from '@/core/repositories/orcamentos/orcamento_repository'
import type { IParceiroComercialRepository } from '@/core/repositories/parceiros_comerciais/parceiro_comercial_repository'
import type { IQuartoRepository } from '@/core/repositories/quartos/quarto.repository'
import type { IRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/regime_alimentacao.repository'
import type {
  IReservaHospedeRepository,
  IReservaRepository,
} from '@/core/repositories/reservas/reserva_repository'
import { find_hospede_vinculado } from '@/core/services/hospede_vinculado_service'
import { montar_observacoes_conversao } from '@/core/services/observacoes_conversao_service'
import { TitularHospedeService } from '@/core/services/titular_hospede_service'
import type { ConsultarDisponibilidadeUseCase } from '@/core/usecases/reservas/consultar_disponibilidade_use_case'

const MAX_ALTERNATIVAS = 5

export interface ConverterOrcamentoEmReservaInput {
  id: string
  hotel_id: string
  user_id?: string | null
  quarto_id: string
}

export class ConverterOrcamentoEmReservaUseCase {
  constructor(
    private readonly orcamentos: IOrcamentoRepository,
    private readonly reservas: IReservaRepository,
    private readonly reserva_hospedes: IReservaHospedeRepository,
    private readonly quartos: IQuartoRepository,
    private readonly regimes: IRegimeAlimentacaoRepository,
    private readonly parceiros: IParceiroComercialRepository,
    private readonly disponibilidade: ConsultarDisponibilidadeUseCase,
    private readonly obter_data_hoje: () => string,
    private readonly hospedes?: IHospedeRepository
  ) {
    this.titular_service = new TitularHospedeService(hospedes, reserva_hospedes)
  }

  private readonly titular_service: TitularHospedeService

  async execute(input: ConverterOrcamentoEmReservaInput): Promise<Reserva> {
    const { hotel_id, quarto_id, user_id } = input

    const orcamento = await this.orcamentos.find_by_id(input.id, hotel_id)
    if (!orcamento) throw new OrcamentoNotFoundError()
    if (!orcamento.pode_ser_convertido) throw new OrcamentoNaoConversivelError()

    if (orcamento.check_in < this.obter_data_hoje()) {
      throw new OrcamentoValidationError(
        'Não é possível converter um orçamento com check-in no passado.'
      )
    }

    const lead = orcamento.lead
    if (!lead) {
      throw new OrcamentoValidationError('Lead do orçamento não encontrado.')
    }

    if (orcamento.hospede_id) {
      await find_hospede_vinculado(
        this.hospedes,
        hotel_id,
        orcamento.hospede_id
      )
    }
    const titular_input = {
      hospede_id: orcamento.hospede_id,
      nome: lead.nome,
      telefone: lead.telefone || null,
      email: lead.email || null,
    }
    this.titular_service.validate(titular_input)

    const quarto = await this.quartos.find_by_id(quarto_id, hotel_id)
    if (!quarto) {
      throw new ReservaValidationError('Suíte (quarto) não encontrada.')
    }
    if (quarto.status !== 'S') {
      throw new ReservaValidationError('A suíte selecionada está inativa.')
    }
    if (quarto.categoria_id !== orcamento.categoria_quarto_id) {
      throw new ReservaValidationError(
        'A suíte selecionada não pertence à categoria do orçamento.'
      )
    }

    const total_pessoas =
      orcamento.quantidade_adultos + orcamento.quantidade_criancas
    if (total_pessoas > quarto.limite_hospedes) {
      throw new ReservaValidationError(
        `A quantidade de pessoas excede a capacidade máxima da suíte (${quarto.limite_hospedes} pessoas).`
      )
    }

    const regime = await this.regimes.find_by_id(
      orcamento.regime_alimentacao_id,
      hotel_id
    )
    if (!regime) {
      throw new ReservaValidationError('Regime de alimentação não encontrado.')
    }
    if (!regime.ativo) {
      throw new ReservaValidationError(
        'O regime de alimentação selecionado está inativo.'
      )
    }

    if (orcamento.parceiro_id) {
      const parceiro = await this.parceiros.find_by_id(
        orcamento.parceiro_id,
        hotel_id
      )
      if (!parceiro) {
        throw new ReservaValidationError('Parceiro comercial não encontrado.')
      }
      if (parceiro.status !== 'ativo') {
        throw new ReservaValidationError(
          'O parceiro comercial selecionado está inativo.'
        )
      }
    }

    const conflito = await this.reservas.find_conflito(
      quarto_id,
      orcamento.check_in,
      orcamento.check_out
    )
    if (conflito) {
      const disponiveis = await this.disponibilidade.execute({
        hotel_id,
        check_in: orcamento.check_in,
        check_out: orcamento.check_out,
        regime_alimentacao_id: orcamento.regime_alimentacao_id,
        pessoas: total_pessoas,
        parceiro_id: orcamento.parceiro_id,
      })
      const alternativas = disponiveis
        .filter(q => q.categoria_id === orcamento.categoria_quarto_id)
        .slice(0, MAX_ALTERNATIVAS)
      throw new ReservaConflitoError(
        'A suíte selecionada já possui reserva no período informado.',
        alternativas
      )
    }

    // Titular resolvido (vinculado ou criado) e a linha da posição 1 montada
    // antes de qualquer escrita da reserva; reserva + pivô gravadas juntas (RNF06).
    const titular = await this.titular_service.position(
      hotel_id,
      await this.titular_service.resolve(hotel_id, titular_input)
    )
    const codigo = await this.reservas.gerar_proximo_codigo(hotel_id)
    const reserva = await this.reservas.create({
      hotel_id,
      codigo,
      titular_nome: lead.nome,
      titular_telefone: lead.telefone || null,
      titular_email: lead.email || null,
      quarto_id,
      regime_alimentacao_id: orcamento.regime_alimentacao_id,
      parceiro_id: orcamento.parceiro_id,
      parceiro_comercial_id: orcamento.parceiro_id,
      check_in: orcamento.check_in,
      check_out: orcamento.check_out,
      quantidade_adultos: orcamento.quantidade_adultos,
      quantidade_criancas: orcamento.quantidade_criancas,
      valor_total: normalize_valor_diaria(orcamento.valor_total),
      valor_bruto_total: orcamento.valor_bruto_total,
      desconto_tipo: orcamento.desconto_tipo,
      desconto_valor: orcamento.desconto_valor,
      valor_desconto_total: orcamento.valor_desconto_total,
      cupom_desconto: orcamento.cupom_desconto ?? null,
      desconto_autorizado_por_id: orcamento.desconto_autorizado_por_id,
      detalhamento_diarias: orcamento.detalhamento_noites as DiariaReserva[],
      status: 'a_confirmar',
      token_fnrh: randomBytes(24).toString('base64url'),
      token_fnrh_ativo: true,
      observacoes: montar_observacoes_conversao({
        observacoes: orcamento.observacoes,
        quantidade_pets: orcamento.quantidade_pets,
        cupom_desconto: orcamento.cupom_desconto,
      }),
      orcamento_id: orcamento.id,
      titular,
    })

    await this.reservas.create_status_historico(
      reserva.id,
      null,
      'a_confirmar',
      user_id
    )

    await this.orcamentos.marcar_como_convertido(orcamento.id, hotel_id, {
      id: reserva.id,
      codigo: reserva.codigo,
    })

    const hospedes = await this.reserva_hospedes.find_by_reserva_id(
      hotel_id,
      reserva.id
    )
    return new Reserva({
      ...reserva,
      hospedes,
      quarto: {
        id: quarto.id,
        identificacao: quarto.identificacao,
        categoria_nome: quarto.categoria?.nome ?? '',
      },
      regime_alimentacao: {
        id: regime.id,
        titulo: regime.titulo,
        cor_pulseira: regime.cor_pulseira,
      },
    })
  }
}
