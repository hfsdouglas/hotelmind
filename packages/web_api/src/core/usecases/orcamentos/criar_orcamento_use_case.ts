import { randomUUID } from 'node:crypto'
import type {
  DescontoDiarioInput,
  DescontoGeralInput,
  NoiteCalculadaOrcamento,
  OrcamentoStatus,
} from '@hotelmind/contracts'
import { build_diarias } from '@/core/entities/diarias_with_desconto'
import type { Orcamento } from '@/core/entities/orcamento'
import { CategoriaQuartoNotFoundError } from '@/core/errors/categoria_quarto_errors'
import { LeadNotFoundError } from '@/core/errors/lead_errors'
import { OrcamentoValidationError } from '@/core/errors/orcamento_errors'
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
import { CriarLeadUseCase } from '@/core/usecases/leads/criar_lead_use_case'

export interface CriarOrcamentoInput {
  hotel_id: string
  user_id?: string | null
  regime_alimentacao_id: string
  categoria_quarto_id: string
  parceiro_id?: string | null
  check_in: string
  check_out: string
  quantidade_adultos: number
  quantidade_criancas?: number
  quantidade_pets?: number
  observacoes?: string | null
  cupom_desconto?: string | null
  desconto_geral?: DescontoGeralInput | null
  descontos_diarios?: DescontoDiarioInput[]
  token_autorizacao_desconto?: string | null
  lead_id?: string
  lead?: {
    nome: string
    telefone: string
    email: string
  }
  /** Optional link to a registered guest of the same hotel. */
  hospede_id?: string | null
}

export class CriarOrcamentoUseCase {
  constructor(
    private readonly orcamentos: IOrcamentoRepository,
    private readonly leads: ILeadRepository,
    private readonly regimes_alimentacao: IRegimeAlimentacaoRepository,
    private readonly categorias: ICategoriaQuartoRepository,
    private readonly tarifarios: ITarifarioRepository,
    private readonly parceiros?: IParceiroComercialRepository,
    private readonly pricing_service: TarifarioPricingService = new TarifarioPricingService(),
    private readonly criar_lead_use_case: CriarLeadUseCase = new CriarLeadUseCase(
      leads
    ),
    descontos?: DescontoDeps,
    private readonly hospedes?: IHospedeRepository
  ) {
    this.desconto_request = new DescontoRequestService(descontos)
  }

  private readonly desconto_request: DescontoRequestService

  async execute(input: CriarOrcamentoInput): Promise<Orcamento> {
    await this.desconto_request.validate_pets(
      input.hotel_id,
      input.quantidade_pets
    )

    // 0. Validar hóspede vinculado (mesmo hotel) antes de gravar qualquer dado
    const hospede_id = input.hospede_id || null
    if (hospede_id) {
      await find_hospede_vinculado(this.hospedes, input.hotel_id, hospede_id)
    }

    // 1. Validar ou criar lead
    let lead_id = input.lead_id
    if (input.lead) {
      const lead = await this.criar_lead_use_case.execute({
        hotel_id: input.hotel_id,
        nome: input.lead.nome,
        telefone: input.lead.telefone,
        email: input.lead.email,
      })
      lead_id = lead.id
    } else if (lead_id) {
      const existing = await this.leads.find_by_id(lead_id, input.hotel_id)
      if (!existing) {
        throw new LeadNotFoundError()
      }
    } else {
      throw new OrcamentoValidationError(
        'Informe os dados do lead para o orçamento.'
      )
    }

    // 2. Validar parceiro comercial se informado
    const final_parceiro_id = input.parceiro_id || null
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

    // 3. Validar categoria de acomodação
    const categoria = await this.categorias.find_by_id(
      input.categoria_quarto_id,
      input.hotel_id
    )
    if (!categoria) {
      throw new CategoriaQuartoNotFoundError()
    }
    if (!categoria.is_ativa) {
      throw new CategoriaQuartoInativaError()
    }

    // 4. Validar regime de alimentação
    const regime = await this.regimes_alimentacao.find_by_id(
      input.regime_alimentacao_id,
      input.hotel_id
    )
    if (!regime) {
      throw new RegimeAlimentacaoNotFoundError()
    }
    if (!regime.ativo) {
      throw new OrcamentoValidationError(
        'O regime de alimentação selecionado está inativo.'
      )
    }

    // 5. Calcular tarifas sem checar disponibilidade de quartos físicos
    const tarifarios_ativos = await this.tarifarios.find_active_for_range({
      hotel_id: input.hotel_id,
      categoria_quarto_id: input.categoria_quarto_id,
      parceiro_id: final_parceiro_id,
      data_inicio: input.check_in,
      data_fim: input.check_out,
    })

    const tarifarios_do_regime = tarifarios_ativos.filter(
      t => t.regime_alimentacao_id === input.regime_alimentacao_id
    )

    const calculo = this.pricing_service.calcular_reserva({
      hotel_id: input.hotel_id,
      categoria_quarto_id: input.categoria_quarto_id,
      parceiro_id: final_parceiro_id,
      check_in: input.check_in,
      check_out: input.check_out,
      tarifarios: tarifarios_do_regime,
    })

    const desconto = await this.desconto_request.apply({
      hotel_id: input.hotel_id,
      user_id: input.user_id,
      noites: calculo.noites,
      descontos_diarios: input.descontos_diarios,
      desconto_geral: input.desconto_geral,
      token_autorizacao_desconto: input.token_autorizacao_desconto,
    })

    const token_publico = randomUUID().replace(/-/g, '')

    return this.orcamentos.create({
      hotel_id: input.hotel_id,
      lead_id,
      hospede_id,
      parceiro_id: final_parceiro_id,
      regime_alimentacao_id: input.regime_alimentacao_id,
      categoria_quarto_id: input.categoria_quarto_id,
      check_in: input.check_in,
      check_out: input.check_out,
      quantidade_adultos: input.quantidade_adultos,
      quantidade_criancas: input.quantidade_criancas ?? 0,
      quantidade_pets: input.quantidade_pets ?? 0,
      valor_total: desconto.calculation.valor_total,
      valor_bruto_total: desconto.calculation.valor_bruto_total,
      desconto_tipo: desconto.desconto_tipo,
      desconto_valor: desconto.desconto_valor,
      valor_desconto_total: desconto.calculation.valor_desconto_total,
      desconto_autorizado_por_id: desconto.desconto_autorizado_por_id,
      detalhamento_noites: build_diarias(
        calculo.noites,
        desconto.calculation
      ) as NoiteCalculadaOrcamento[],
      token_publico,
      status: 'pendente' as OrcamentoStatus,
      observacoes: input.observacoes,
      cupom_desconto: input.cupom_desconto,
    })
  }
}
