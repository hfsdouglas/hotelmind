import type {
  DescontoDiarioInput,
  DescontoGeralInput,
  DescontoTipo,
  NoiteCalculadaOrcamento,
  OrcamentoStatus,
} from '@hotelmind/contracts'
import { build_diarias } from '@/core/entities/diarias_with_desconto'
import type { Orcamento } from '@/core/entities/orcamento'
import { CategoriaQuartoNotFoundError } from '@/core/errors/categoria_quarto_errors'
import {
  OrcamentoConvertidoError,
  OrcamentoNotFoundError,
  OrcamentoValidationError,
} from '@/core/errors/orcamento_errors'
import { CategoriaQuartoInativaError } from '@/core/errors/quarto_errors'
import { RegimeAlimentacaoNotFoundError } from '@/core/errors/regime_alimentacao_errors'
import type { ICategoriaQuartoRepository } from '@/core/repositories/categorias_quartos/categoria_quarto.repository'
import type { IHospedeRepository } from '@/core/repositories/hospedes/hospede.repository'
import type { ILeadRepository } from '@/core/repositories/leads/lead_repository'
import type { IOrcamentoRepository } from '@/core/repositories/orcamentos/orcamento_repository'
import type { IParceiroComercialRepository } from '@/core/repositories/parceiros_comerciais/parceiro_comercial_repository'
import type { IRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/regime_alimentacao.repository'
import type { ITarifarioRepository } from '@/core/repositories/tarifarios/tarifario.repository'
import {
  type DescontoDeps,
  DescontoRequestService,
} from '@/core/services/desconto_request_service'
import { find_hospede_vinculado } from '@/core/services/hospede_vinculado_service'
import { TarifarioPricingService } from '@/core/services/tarifario_pricing_service'

export interface EditarOrcamentoInput {
  id: string
  hotel_id: string
  user_id?: string | null
  regime_alimentacao_id?: string
  categoria_quarto_id?: string
  parceiro_id?: string | null
  check_in?: string
  check_out?: string
  quantidade_adultos?: number
  quantidade_criancas?: number
  quantidade_pets?: number
  observacoes?: string | null
  cupom_desconto?: string | null
  desconto_geral?: DescontoGeralInput | null
  descontos_diarios?: DescontoDiarioInput[]
  token_autorizacao_desconto?: string | null
  status?: OrcamentoStatus
  lead?: {
    nome?: string
    telefone?: string
    email?: string
  }
  /** Absent keeps the link, `null` unlinks, an id links (same hotel only). */
  hospede_id?: string | null
}

export class EditarOrcamentoUseCase {
  constructor(
    private readonly orcamentos: IOrcamentoRepository,
    private readonly regimes_alimentacao: IRegimeAlimentacaoRepository,
    private readonly categorias: ICategoriaQuartoRepository,
    private readonly tarifarios: ITarifarioRepository,
    private readonly leads?: ILeadRepository,
    private readonly parceiros?: IParceiroComercialRepository,
    private readonly pricing_service: TarifarioPricingService = new TarifarioPricingService(),
    descontos?: DescontoDeps,
    private readonly hospedes?: IHospedeRepository
  ) {
    this.desconto_request = new DescontoRequestService(descontos)
  }

  private readonly desconto_request: DescontoRequestService

  async execute(input: EditarOrcamentoInput): Promise<Orcamento> {
    const existing = await this.orcamentos.find_by_id(input.id, input.hotel_id)
    if (!existing) {
      throw new OrcamentoNotFoundError()
    }
    if (existing.esta_convertido) {
      throw new OrcamentoConvertidoError(
        'Orçamentos convertidos em reserva não podem ser alterados.'
      )
    }

    const hospede_id =
      input.hospede_id !== undefined ? input.hospede_id || null : undefined
    if (hospede_id) {
      await find_hospede_vinculado(this.hospedes, input.hotel_id, hospede_id)
    }

    await this.desconto_request.validate_pets(
      input.hotel_id,
      input.quantidade_pets
    )

    const check_in = input.check_in ?? existing.check_in
    const check_out = input.check_out ?? existing.check_out
    const regime_id =
      input.regime_alimentacao_id ?? existing.regime_alimentacao_id
    const categoria_id =
      input.categoria_quarto_id ?? existing.categoria_quarto_id
    const final_parceiro_id =
      input.parceiro_id !== undefined
        ? input.parceiro_id || null
        : existing.parceiro_id

    if (final_parceiro_id && this.parceiros) {
      const parceiro = await this.parceiros.find_by_id(
        final_parceiro_id,
        input.hotel_id
      )
      if (!parceiro) {
        throw new OrcamentoValidationError('Parceiro comercial não encontrado.')
      }
      if (parceiro.status !== 'ativo') {
        throw new OrcamentoValidationError(
          'O parceiro comercial selecionado está inativo.'
        )
      }
    }

    const needs_recalc =
      check_in !== existing.check_in ||
      check_out !== existing.check_out ||
      regime_id !== existing.regime_alimentacao_id ||
      categoria_id !== existing.categoria_quarto_id ||
      final_parceiro_id !== existing.parceiro_id
    const descontos_provided =
      input.desconto_geral !== undefined ||
      input.descontos_diarios !== undefined

    let valor_total = existing.valor_total
    let valor_bruto_total = existing.valor_bruto_total
    let valor_desconto_total = existing.valor_desconto_total
    let desconto_tipo: DescontoTipo | null = existing.desconto_tipo
    let desconto_valor: number | null = existing.desconto_valor
    let desconto_autorizado_por_id: string | null =
      existing.desconto_autorizado_por_id
    let detalhamento_noites = existing.detalhamento_noites

    if (needs_recalc || descontos_provided) {
      if (check_in >= check_out) {
        throw new OrcamentoValidationError(
          'A data de check-out deve ser posterior à data de check-in.'
        )
      }

      const reuse_noites =
        !needs_recalc && existing.detalhamento_noites.length > 0

      let noites_brutas: {
        data: string
        tarifario_id: string
        tarifario_nome: string
        valor_diaria: string
      }[]

      if (reuse_noites) {
        noites_brutas = existing.detalhamento_noites.map(n => ({
          data: n.data,
          tarifario_id: n.tarifario_id,
          tarifario_nome: n.tarifario_nome,
          valor_diaria: n.vlbruto ?? n.valor_diaria,
        }))
      } else {
        const regime = await this.regimes_alimentacao.find_by_id(
          regime_id,
          input.hotel_id
        )
        if (!regime) throw new RegimeAlimentacaoNotFoundError()
        if (!regime.ativo)
          throw new OrcamentoValidationError(
            'O regime de alimentação selecionado está inativo.'
          )

        const categoria = await this.categorias.find_by_id(
          categoria_id,
          input.hotel_id
        )
        if (!categoria) throw new CategoriaQuartoNotFoundError()
        if (!categoria.is_ativa) throw new CategoriaQuartoInativaError()

        const tarifarios_ativos = await this.tarifarios.find_active_for_range({
          hotel_id: input.hotel_id,
          categoria_quarto_id: categoria_id,
          parceiro_id: final_parceiro_id,
          data_inicio: check_in,
          data_fim: check_out,
        })

        const tarifarios_do_regime = tarifarios_ativos.filter(
          t => t.regime_alimentacao_id === regime_id
        )

        noites_brutas = this.pricing_service.calcular_reserva({
          hotel_id: input.hotel_id,
          categoria_quarto_id: categoria_id,
          parceiro_id: final_parceiro_id,
          check_in,
          check_out,
          tarifarios: tarifarios_do_regime,
        }).noites
      }

      const desconto = await this.desconto_request.apply({
        hotel_id: input.hotel_id,
        user_id: input.user_id,
        noites: noites_brutas,
        descontos_diarios: input.descontos_diarios,
        desconto_geral: input.desconto_geral,
        token_autorizacao_desconto: input.token_autorizacao_desconto,
      })

      valor_total = desconto.calculation.valor_total
      valor_bruto_total = desconto.calculation.valor_bruto_total
      valor_desconto_total = desconto.calculation.valor_desconto_total
      desconto_tipo = desconto.desconto_tipo
      desconto_valor = desconto.desconto_valor
      desconto_autorizado_por_id = desconto.desconto_autorizado_por_id
      detalhamento_noites = build_diarias(
        noites_brutas,
        desconto.calculation
      ) as NoiteCalculadaOrcamento[]
    }

    if (input.lead && this.leads && existing.lead_id) {
      await this.leads.update({
        id: existing.lead_id,
        hotel_id: input.hotel_id,
        nome: input.lead.nome,
        telefone: input.lead.telefone,
        email: input.lead.email,
      })
    }

    return this.orcamentos.update({
      id: input.id,
      hotel_id: input.hotel_id,
      hospede_id,
      parceiro_id:
        input.parceiro_id !== undefined ? final_parceiro_id : undefined,
      regime_alimentacao_id: input.regime_alimentacao_id,
      categoria_quarto_id: input.categoria_quarto_id,
      check_in: input.check_in,
      check_out: input.check_out,
      quantidade_adultos: input.quantidade_adultos,
      quantidade_criancas: input.quantidade_criancas,
      quantidade_pets: input.quantidade_pets,
      valor_total,
      valor_bruto_total,
      desconto_tipo,
      desconto_valor,
      valor_desconto_total,
      desconto_autorizado_por_id,
      detalhamento_noites,
      status: input.status,
      observacoes: input.observacoes,
      cupom_desconto: input.cupom_desconto,
    })
  }
}
