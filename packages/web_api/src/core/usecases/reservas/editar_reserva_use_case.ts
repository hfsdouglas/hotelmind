import type {
  DiscountType,
  ReservaStatus,
  UpdateReservaPayload,
} from '@hotelmind/contracts'
import { build_daily_rates } from '@/core/entities/daily_rates_with_discount'
import { Reserva } from '@/core/entities/reserva'
import {
  ReservaConflitoError,
  ReservaNotFoundError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import type { IParceiroComercialRepository } from '@/core/repositories/parceiros_comerciais/parceiro_comercial_repository'
import type { IQuartoRepository } from '@/core/repositories/quartos/quarto.repository'
import type { IRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/regime_alimentacao.repository'
import type {
  IReservaHospedeRepository,
  IReservaRepository,
} from '@/core/repositories/reservas/reserva_repository'
import type { ITarifarioRepository } from '@/core/repositories/tarifarios/tarifario.repository'
import {
  type DiscountDeps,
  DiscountRequestService,
} from '@/core/services/discount_request_service'
import {
  type RealizationTimestamps,
  ReservaStatusService,
} from '@/core/services/reserva_status_service'
import { TarifarioPricingService } from '@/core/services/tarifario_pricing_service'
import { ConsultarDisponibilidadeUseCase } from '@/core/usecases/reservas/consultar_disponibilidade_use_case'

export interface EditarReservaInput {
  reserva_id: string
  hotel_id: string
  dados: UpdateReservaPayload
  user_id?: string | null
}

export class EditarReservaUseCase {
  constructor(
    private readonly reservas_repo: IReservaRepository,
    private readonly reserva_hospedes_repo: IReservaHospedeRepository,
    private readonly quartos_repo: IQuartoRepository,
    private readonly regimes_repo: IRegimeAlimentacaoRepository,
    private readonly tarifarios_repo: ITarifarioRepository,
    private readonly parceiros_repo?: IParceiroComercialRepository,
    private readonly pricing_service: TarifarioPricingService = new TarifarioPricingService(),
    private readonly status_service: ReservaStatusService = new ReservaStatusService(),
    private readonly disponibilidade_use_case: ConsultarDisponibilidadeUseCase = new ConsultarDisponibilidadeUseCase(
      reservas_repo,
      quartos_repo,
      tarifarios_repo,
      pricing_service
    ),
    discounts?: DiscountDeps,
    private readonly now: () => Date = () => new Date()
  ) {
    this.discount_request = new DiscountRequestService(discounts)
  }

  private readonly discount_request: DiscountRequestService

  async execute(input: EditarReservaInput): Promise<Reserva> {
    const { reserva_id, hotel_id, dados } = input

    const reserva = await this.reservas_repo.find_by_id(reserva_id, hotel_id)
    if (!reserva) {
      throw new ReservaNotFoundError()
    }

    if (reserva.status !== 'a_confirmar' && reserva.status !== 'confirmada') {
      throw new ReservaValidationError(
        `Apenas reservas com status 'A confirmar' ou 'Confirmada' podem ser editadas (status atual: '${reserva.status}').`
      )
    }

    await this.discount_request.validate_pets(hotel_id, dados.quantidade_pets)

    const check_in = dados.check_in ?? reserva.check_in
    const check_out = dados.check_out ?? reserva.check_out
    const quarto_id = dados.quarto_id ?? reserva.quarto_id
    const regime_alimentacao_id =
      dados.regime_alimentacao_id ?? reserva.regime_alimentacao_id
    const quantidade_adultos =
      dados.quantidade_adultos ?? reserva.quantidade_adultos
    const quantidade_criancas =
      dados.quantidade_criancas !== undefined
        ? dados.quantidade_criancas
        : reserva.quantidade_criancas

    if (check_in >= check_out) {
      throw new ReservaValidationError(
        'A data de check-out deve ser posterior à data de check-in.'
      )
    }

    const quarto = await this.quartos_repo.find_by_id(quarto_id, hotel_id)
    if (!quarto) {
      throw new ReservaValidationError('Suíte (quarto) não encontrada.')
    }
    if (quarto.status !== 'S') {
      throw new ReservaValidationError('A suíte selecionada está inativa.')
    }

    const total_pessoas = quantidade_adultos + (quantidade_criancas || 0)
    if (total_pessoas > quarto.limite_hospedes) {
      throw new ReservaValidationError(
        `A quantidade de pessoas excede a capacidade máxima da suíte (${quarto.limite_hospedes} pessoas).`
      )
    }

    const regime = await this.regimes_repo.find_by_id(
      regime_alimentacao_id,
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

    const input_parceiro =
      dados.parceiro_id !== undefined
        ? dados.parceiro_id
        : dados.parceiro_comercial_id
    const reserva_parceiro =
      reserva.parceiro_id !== undefined
        ? reserva.parceiro_id
        : reserva.parceiro_comercial_id
    const parceiro_id =
      input_parceiro !== undefined ? input_parceiro : reserva_parceiro

    if (parceiro_id && this.parceiros_repo) {
      const parceiro = await this.parceiros_repo.find_by_id(
        parceiro_id,
        hotel_id
      )
      if (!parceiro) {
        throw new ReservaValidationError('Parceiro comercial não encontrado.')
      }
      if (parceiro_id !== reserva_parceiro && parceiro.status !== 'ativo') {
        throw new ReservaValidationError(
          'O parceiro comercial selecionado está inativo.'
        )
      }
    }

    // Checar conflito se datas ou quarto mudaram
    const datas_mudaram =
      check_in !== reserva.check_in || check_out !== reserva.check_out
    const quarto_mudou = quarto_id !== reserva.quarto_id
    const parceiro_mudou = parceiro_id !== reserva_parceiro

    if (datas_mudaram || quarto_mudou) {
      const conflito = await this.reservas_repo.find_conflito(
        quarto_id,
        check_in,
        check_out,
        reserva.id
      )
      if (conflito) {
        const alternativas = await this.disponibilidade_use_case.execute({
          hotel_id,
          check_in,
          check_out,
          regime_alimentacao_id,
          pessoas: total_pessoas,
          parceiro_id,
          ignorar_reserva_id: reserva.id,
        })
        throw new ReservaConflitoError(
          'A suíte selecionada já possui reserva no período informado.',
          alternativas.slice(0, 5)
        )
      }
    }

    // Re-price when dates, room, meal plan or partner changed; discounts are
    // (re)applied on the server whenever they are provided.
    const needs_repricing =
      datas_mudaram ||
      quarto_mudou ||
      regime_alimentacao_id !== reserva.regime_alimentacao_id ||
      parceiro_mudou
    const discounts_provided =
      dados.general_discount !== undefined ||
      dados.daily_discounts !== undefined

    let valor_total = reserva.valor_total
    let gross_total = reserva.gross_total
    let discount_total = reserva.discount_total
    let discount_type: DiscountType | null = reserva.discount_type
    let discount_value: number | null = reserva.discount_value
    let discount_authorized_by_id: string | null =
      reserva.discount_authorized_by_id
    let detalhamento_diarias = reserva.detalhamento_diarias

    if (needs_repricing || discounts_provided) {
      const gross_nights =
        !needs_repricing && reserva.detalhamento_diarias.length > 0
          ? reserva.detalhamento_diarias.map(n => ({
              data: n.data,
              tarifario_id: n.tarifario_id,
              tarifario_nome: n.tarifario_nome,
              valor_diaria: n.gross_value ?? n.valor_diaria,
            }))
          : await this.calculate_gross_nights({
              hotel_id,
              categoria_quarto_id: quarto.categoria_id,
              parceiro_id,
              check_in,
              check_out,
              regime_alimentacao_id,
            })

      const discount = await this.discount_request.apply({
        hotel_id,
        user_id: input.user_id,
        nights: gross_nights,
        daily_discounts: dados.daily_discounts,
        general_discount: dados.general_discount,
        discount_authorization_token: dados.discount_authorization_token,
      })

      valor_total = discount.calculation.valor_total
      gross_total = discount.calculation.gross_total
      discount_total = discount.calculation.discount_total
      discount_type = discount.discount_type
      discount_value = discount.discount_value
      discount_authorized_by_id = discount.discount_authorized_by_id
      detalhamento_diarias = build_daily_rates(
        gross_nights,
        discount.calculation
      )
    }

    // Reduzir pessoas remove as linhas da pivô acima do novo total, exceto
    // fichas preenchidas (RF23); aumentar não grava linhas (posições virtuais).
    if (total_pessoas < reserva.total_hospedes) {
      const rows = await this.reserva_hospedes_repo.find_by_reserva_id(
        hotel_id,
        reserva.id
      )
      const preenchidas = rows.filter(
        h => h.posicao > total_pessoas && h.ficha_status === 'preenchida'
      )
      if (preenchidas.length > 0) {
        throw new ReservaValidationError(
          `Não é possível reduzir a quantidade de pessoas pois as posições (${preenchidas.map(h => h.posicao).join(', ')}) contêm fichas já preenchidas.`
        )
      }
      await this.reserva_hospedes_repo.remove_above(
        hotel_id,
        reserva.id,
        total_pessoas
      )
    }

    let status_final: ReservaStatus = reserva.status
    let realization_timestamps: RealizationTimestamps = {}
    if (dados.status && dados.status !== reserva.status) {
      this.status_service.validar_transicao(reserva.status, dados.status)
      status_final = dados.status
      realization_timestamps = this.status_service.realization_timestamps(
        reserva.status,
        dados.status,
        this.now()
      )
      await this.reservas_repo.create_status_historico(
        reserva.id,
        reserva.status,
        dados.status,
        input.user_id
      )
    }

    const updated = await this.reservas_repo.update(reserva.id, hotel_id, {
      titular_nome: dados.titular_nome ?? reserva.titular_nome,
      titular_telefone:
        dados.titular_telefone !== undefined
          ? dados.titular_telefone
          : reserva.titular_telefone,
      titular_email:
        dados.titular_email !== undefined
          ? dados.titular_email
          : reserva.titular_email,
      quarto_id,
      regime_alimentacao_id,
      parceiro_id,
      parceiro_comercial_id: parceiro_id,
      check_in,
      check_out,
      quantidade_adultos,
      quantidade_criancas,
      valor_total,
      gross_total,
      discount_type,
      discount_value,
      discount_total,
      coupon_code:
        dados.cupom_desconto !== undefined
          ? dados.cupom_desconto
          : reserva.coupon_code,
      discount_authorized_by_id,
      detalhamento_diarias,
      status: status_final,
      ...realization_timestamps,
      observacoes:
        dados.observacoes !== undefined
          ? dados.observacoes
          : reserva.observacoes,
    })

    if (!updated) {
      throw new ReservaNotFoundError()
    }

    const hospedes = await this.reserva_hospedes_repo.find_by_reserva_id(
      hotel_id,
      reserva.id
    )
    return new Reserva({
      ...updated,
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

  private async calculate_gross_nights(params: {
    hotel_id: string
    categoria_quarto_id: string
    parceiro_id: string | null | undefined
    check_in: string
    check_out: string
    regime_alimentacao_id: string
  }) {
    const tarifarios_ativos = await this.tarifarios_repo.find_active_for_range({
      hotel_id: params.hotel_id,
      categoria_quarto_id: params.categoria_quarto_id,
      parceiro_id: params.parceiro_id,
      data_inicio: params.check_in,
      data_fim: params.check_out,
    })

    const do_regime = tarifarios_ativos.filter(
      t => t.regime_alimentacao_id === params.regime_alimentacao_id
    )

    return this.pricing_service.calcular_reserva({
      hotel_id: params.hotel_id,
      categoria_quarto_id: params.categoria_quarto_id,
      parceiro_id: params.parceiro_id,
      check_in: params.check_in,
      check_out: params.check_out,
      tarifarios: do_regime,
    }).noites
  }
}
