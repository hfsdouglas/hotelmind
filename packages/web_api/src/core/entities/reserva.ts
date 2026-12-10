import type {
  DescontoTipo,
  DiariaReserva,
  ReservaStatus,
} from '@hotelmind/contracts'
import {
  normalize_desconto_valor,
  resolve_desconto_totals,
} from '@/core/entities/desconto_totals'
import { ReservaHospede } from '@/core/entities/reserva_hospede'
import { is_valid_iso_date } from '@/core/entities/tarifario'
import { ReservaValidationError } from '@/core/errors/reserva_errors'

export interface ReservaProps {
  id: string
  hotel_id: string
  codigo: string
  /** Hóspede cadastrado que é o titular (dados vêm dele). */
  titular_id?: string | null
  titular_nome: string
  titular_telefone?: string | null
  titular_email?: string | null
  quarto_id: string
  regime_alimentacao_id: string
  parceiro_id?: string | null
  parceiro_comercial_id?: string | null
  check_in: string
  check_out: string
  quantidade_adultos: number
  quantidade_criancas?: number
  quantidade_pets?: number
  valor_total: string
  valor_bruto_total?: string | null
  desconto_tipo?: DescontoTipo | null
  desconto_valor?: number | string | { toString(): string } | null
  valor_desconto_total?: string | null
  cupom_desconto?: string | null
  desconto_autorizado_por_id?: string | null
  detalhamento_diarias: DiariaReserva[]
  status: ReservaStatus
  token_fnrh: string
  token_fnrh_ativo?: boolean
  fnrh_enviada_em?: Date | string | null
  check_in_realizado_em?: Date | string | null
  check_out_realizado_em?: Date | string | null
  observacoes?: string | null
  orcamento_id?: string | null
  quarto?: {
    id: string
    identificacao: string
    categoria_nome: string
  }
  regime_alimentacao?: {
    id: string
    titulo: string
    cor_pulseira: string
  }
  parceiro?: {
    id: string
    razao_social: string
  } | null
  parceiro_comercial?: {
    id: string
    razao_social: string
  } | null
  hospedes?: ReservaHospede[]
  created_at: Date
  updated_at: Date
}

export class Reserva {
  readonly id: string
  readonly hotel_id: string
  readonly codigo: string
  readonly titular_id: string | null
  readonly titular_nome: string
  readonly titular_telefone: string | null
  readonly titular_email: string | null
  readonly quarto_id: string
  readonly regime_alimentacao_id: string
  readonly parceiro_id: string | null
  readonly parceiro_comercial_id: string | null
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
  readonly cupom_desconto: string | null
  readonly desconto_autorizado_por_id: string | null
  readonly detalhamento_diarias: DiariaReserva[]
  readonly status: ReservaStatus
  readonly token_fnrh: string
  readonly token_fnrh_ativo: boolean
  readonly fnrh_enviada_em: Date | null
  readonly check_in_realizado_em: Date | null
  readonly check_out_realizado_em: Date | null
  readonly observacoes: string | null
  readonly orcamento_id: string | null
  readonly quarto?: ReservaProps['quarto']
  readonly regime_alimentacao?: ReservaProps['regime_alimentacao']
  readonly parceiro?: ReservaProps['parceiro']
  readonly parceiro_comercial?: ReservaProps['parceiro_comercial']
  readonly hospedes?: ReservaHospede[]
  readonly created_at: Date
  readonly updated_at: Date

  constructor(props: ReservaProps) {
    const nome = props.titular_nome?.trim()
    if (!nome || nome.length < 2) {
      throw new ReservaValidationError(
        'O nome do titular é obrigatório e deve ter pelo menos 2 caracteres.'
      )
    }

    if (props.titular_email) {
      const email = props.titular_email.trim()
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ReservaValidationError('O e-mail do titular é inválido.')
      }
    }

    if (!props.quarto_id) {
      throw new ReservaValidationError('A suíte (quarto) é obrigatória.')
    }

    if (!props.regime_alimentacao_id) {
      throw new ReservaValidationError('O regime de alimentação é obrigatório.')
    }

    if (!is_valid_iso_date(props.check_in)) {
      throw new ReservaValidationError('A data de check-in é inválida.')
    }

    if (!is_valid_iso_date(props.check_out)) {
      throw new ReservaValidationError('A data de check-out é inválida.')
    }

    if (props.check_in >= props.check_out) {
      throw new ReservaValidationError(
        'A data de check-out deve ser posterior à data de check-in.'
      )
    }

    if (props.quantidade_adultos < 1) {
      throw new ReservaValidationError('Informe pelo menos 1 hóspede adulto.')
    }

    const criancas = props.quantidade_criancas ?? 0
    if (criancas < 0) {
      throw new ReservaValidationError(
        'A quantidade de crianças não pode ser negativa.'
      )
    }

    const pets = props.quantidade_pets ?? 0
    if (pets < 0) {
      throw new ReservaValidationError(
        'A quantidade de pets não pode ser negativa.'
      )
    }

    if (!props.token_fnrh) {
      throw new ReservaValidationError(
        'O token exclusivo da FNRH é obrigatório.'
      )
    }

    const totals = resolve_desconto_totals(
      {
        valor_total: props.valor_total,
        valor_bruto_total: props.valor_bruto_total,
        valor_desconto_total: props.valor_desconto_total,
        noites: props.detalhamento_diarias ?? [],
      },
      message => new ReservaValidationError(message)
    )

    this.id = props.id
    this.hotel_id = props.hotel_id
    this.codigo = props.codigo
    this.titular_id = props.titular_id ?? null
    this.titular_nome = nome
    this.titular_telefone = props.titular_telefone?.trim() || null
    this.titular_email = props.titular_email?.trim() || null
    this.quarto_id = props.quarto_id
    this.regime_alimentacao_id = props.regime_alimentacao_id
    const pId = props.parceiro_id ?? props.parceiro_comercial_id ?? null
    this.parceiro_id = pId
    this.parceiro_comercial_id = pId
    this.check_in = props.check_in
    this.check_out = props.check_out
    this.quantidade_adultos = props.quantidade_adultos
    this.quantidade_criancas = criancas
    this.quantidade_pets = pets
    this.valor_total = totals.valor_total
    this.valor_bruto_total = totals.valor_bruto_total
    this.valor_desconto_total = totals.valor_desconto_total
    this.desconto_tipo = props.desconto_tipo ?? null
    this.desconto_valor = normalize_desconto_valor(props.desconto_valor)
    this.cupom_desconto = props.cupom_desconto?.trim() || null
    this.desconto_autorizado_por_id = props.desconto_autorizado_por_id ?? null
    this.detalhamento_diarias = props.detalhamento_diarias || []
    this.status = props.status
    this.token_fnrh = props.token_fnrh
    this.token_fnrh_ativo = props.token_fnrh_ativo ?? true
    this.fnrh_enviada_em = props.fnrh_enviada_em
      ? new Date(props.fnrh_enviada_em)
      : null
    this.check_in_realizado_em = props.check_in_realizado_em
      ? new Date(props.check_in_realizado_em)
      : null
    this.check_out_realizado_em = props.check_out_realizado_em
      ? new Date(props.check_out_realizado_em)
      : null
    this.observacoes = props.observacoes?.trim() || null
    this.orcamento_id = props.orcamento_id ?? null
    this.quarto = props.quarto
    this.regime_alimentacao = props.regime_alimentacao
    const pObj = props.parceiro ?? props.parceiro_comercial ?? null
    this.parceiro = pObj
    this.parceiro_comercial = pObj
    this.hospedes = props.hospedes
    this.created_at = props.created_at
    this.updated_at = props.updated_at
  }

  get total_hospedes(): number {
    return this.quantidade_adultos + this.quantidade_criancas
  }

  /**
   * Positions `1..total_hospedes`: stored pivot rows, with the missing ones
   * as virtual pending positions. Rows above the total are ignored.
   */
  get posicoes_hospedes(): ReservaHospede[] {
    const by_position = new Map(
      (this.hospedes ?? []).map(h => [h.posicao, h] as const)
    )
    const positions: ReservaHospede[] = []
    for (let posicao = 1; posicao <= this.total_hospedes; posicao++) {
      positions.push(
        by_position.get(posicao) ?? ReservaHospede.empty(this.id, posicao)
      )
    }
    return positions
  }

  get fichas_preenchidas(): number {
    return this.posicoes_hospedes.filter(h => h.ficha_status === 'preenchida')
      .length
  }
}
