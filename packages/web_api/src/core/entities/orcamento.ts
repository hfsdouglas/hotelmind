import type {
  DescontoTipo,
  HotelTemaPublico,
  NoiteCalculadaOrcamento,
  OrcamentoStatus,
} from '@hotelmind/contracts'
import {
  normalize_desconto_valor,
  resolve_desconto_totals,
} from '@/core/entities/desconto_totals'
import { is_valid_iso_date } from '@/core/entities/tarifario'
import { OrcamentoValidationError } from '@/core/errors/orcamento_errors'

const STATUS_CONVERSIVEIS: OrcamentoStatus[] = ['pendente', 'aprovado']

export interface OrcamentoProps {
  id: string
  hotel_id: string
  lead_id: string
  hospede_id?: string | null
  parceiro_id?: string | null
  regime_alimentacao_id: string
  categoria_quarto_id: string
  check_in: string
  check_out: string
  quantidade_adultos: number
  quantidade_criancas: number
  quantidade_pets: number
  valor_total: string
  valor_bruto_total?: string | null
  desconto_tipo?: DescontoTipo | null
  desconto_valor?: number | string | { toString(): string } | null
  valor_desconto_total?: string | null
  desconto_autorizado_por_id?: string | null
  detalhamento_noites: NoiteCalculadaOrcamento[]
  token_publico: string
  status: OrcamentoStatus
  observacoes?: string | null
  cupom_desconto?: string | null
  reserva?: { id: string; codigo: string } | null
  lead?: {
    id: string
    nome: string
    telefone: string
    email: string
  }
  hospede?: { id: string; nome_completo: string } | null
  parceiro?: {
    id: string
    razao_social: string
    nome_fantasia?: string | null
  } | null
  hotel?: {
    id: string
    nome_fantasia?: string | null
    nome_hotel?: string | null
    telefone_comercial?: string | null
    celular?: string | null
    email_comercial?: string | null
    endereco?: {
      rua: string
      numero: string
      bairro: string
      complemento?: string | null
      cep: string
      cidade: string
      estado: string
    } | null
    tema?: HotelTemaPublico | null
  }
  regime_alimentacao?: {
    id: string
    titulo: string
    cor_pulseira: string
    descricao?: string | null
  }
  categoria_quarto?: {
    id: string
    nome: string
  }
  created_at: Date
  updated_at: Date
}

export class Orcamento {
  readonly id: string
  readonly hotel_id: string
  readonly lead_id: string
  readonly hospede_id: string | null
  readonly parceiro_id: string | null
  readonly regime_alimentacao_id: string
  readonly categoria_quarto_id: string
  readonly check_in: string
  readonly check_out: string
  readonly quantidade_adultos: number
  readonly quantidade_criancas: number
  readonly quantidade_pets: number
  readonly valor_total: string
  readonly valor_bruto_total: string
  readonly desconto_tipo: DescontoTipo | null
  readonly desconto_valor: number | null
  readonly valor_desconto_total: string
  readonly desconto_autorizado_por_id: string | null
  readonly detalhamento_noites: NoiteCalculadaOrcamento[]
  readonly token_publico: string
  readonly status: OrcamentoStatus
  readonly observacoes?: string | null
  readonly cupom_desconto?: string | null
  readonly reserva: { id: string; codigo: string } | null
  readonly lead?: OrcamentoProps['lead']
  readonly hospede: { id: string; nome_completo: string } | null
  readonly parceiro?: OrcamentoProps['parceiro']
  readonly hotel?: OrcamentoProps['hotel']
  readonly regime_alimentacao?: OrcamentoProps['regime_alimentacao']
  readonly categoria_quarto?: OrcamentoProps['categoria_quarto']
  readonly created_at: Date
  readonly updated_at: Date

  constructor(props: OrcamentoProps) {
    if (!props.lead_id) {
      throw new OrcamentoValidationError('O lead é obrigatório.')
    }
    if (!props.regime_alimentacao_id) {
      throw new OrcamentoValidationError(
        'O regime de alimentação é obrigatório.'
      )
    }
    if (!props.categoria_quarto_id) {
      throw new OrcamentoValidationError(
        'A categoria de acomodação é obrigatória.'
      )
    }
    if (!is_valid_iso_date(props.check_in)) {
      throw new OrcamentoValidationError('A data de check-in é inválida.')
    }
    if (!is_valid_iso_date(props.check_out)) {
      throw new OrcamentoValidationError('A data de check-out é inválida.')
    }
    if (props.check_in >= props.check_out) {
      throw new OrcamentoValidationError(
        'A data de check-out deve ser posterior à data de check-in.'
      )
    }
    if (props.quantidade_adultos < 1) {
      throw new OrcamentoValidationError('Informe pelo menos 1 hóspede adulto.')
    }
    if (props.quantidade_criancas < 0) {
      throw new OrcamentoValidationError(
        'A quantidade de crianças não pode ser negativa.'
      )
    }
    if (props.quantidade_pets < 0) {
      throw new OrcamentoValidationError(
        'A quantidade de pets não pode ser negativa.'
      )
    }
    if (!props.token_publico) {
      throw new OrcamentoValidationError(
        'O token público do orçamento é obrigatório.'
      )
    }

    const totals = resolve_desconto_totals(
      {
        valor_total: props.valor_total,
        valor_bruto_total: props.valor_bruto_total,
        valor_desconto_total: props.valor_desconto_total,
        noites: props.detalhamento_noites ?? [],
      },
      message => new OrcamentoValidationError(message)
    )

    this.id = props.id
    this.hotel_id = props.hotel_id
    this.lead_id = props.lead_id
    this.hospede_id = props.hospede_id ?? null
    this.parceiro_id = props.parceiro_id ?? null
    this.regime_alimentacao_id = props.regime_alimentacao_id
    this.categoria_quarto_id = props.categoria_quarto_id
    this.check_in = props.check_in
    this.check_out = props.check_out
    this.quantidade_adultos = props.quantidade_adultos
    this.quantidade_criancas = props.quantidade_criancas ?? 0
    this.quantidade_pets = props.quantidade_pets ?? 0
    this.valor_total = totals.valor_total
    this.valor_bruto_total = totals.valor_bruto_total
    this.valor_desconto_total = totals.valor_desconto_total
    this.desconto_tipo = props.desconto_tipo ?? null
    this.desconto_valor = normalize_desconto_valor(props.desconto_valor)
    this.desconto_autorizado_por_id = props.desconto_autorizado_por_id ?? null
    this.detalhamento_noites = props.detalhamento_noites
    this.token_publico = props.token_publico
    this.status = props.status
    this.observacoes = props.observacoes
    this.cupom_desconto = props.cupom_desconto
    this.reserva = props.reserva ?? null
    this.lead = props.lead
    this.hospede = props.hospede ?? null
    this.parceiro = props.parceiro ?? null
    this.hotel = props.hotel
    this.regime_alimentacao = props.regime_alimentacao
    this.categoria_quarto = props.categoria_quarto
    this.created_at = props.created_at
    this.updated_at = props.updated_at
  }

  get pode_ser_convertido(): boolean {
    return !this.esta_convertido && STATUS_CONVERSIVEIS.includes(this.status)
  }

  /** A quote is converted once a reservation is linked to it. */
  get esta_convertido(): boolean {
    return this.reserva !== null
  }
}
