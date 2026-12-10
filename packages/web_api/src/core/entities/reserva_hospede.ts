import type { FichaPreenchidaPor, FichaStatus } from '@hotelmind/contracts'
import { normalize_address_cep } from '@/core/entities/address_cep'
import { ReservaValidationError } from '@/core/errors/reserva_errors'
import { FnrhValidationService } from '@/core/services/fnrh_validation_service'

const fnrh_validation = new FnrhValidationService()

/**
 * A guest position of a reservation: the pivot row (`reservas_hospedes`)
 * composed with the linked guest record and address. A virtual (empty)
 * position has `id` and `hospede_id` null.
 */
export interface ReservaHospedeProps {
  id: string | null
  reserva_id: string
  /** Guest (`hospedes`) linked to this position; null for a virtual one. */
  hospede_id?: string | null
  posicao: number
  ficha_status?: FichaStatus
  preenchido_por?: FichaPreenchidaPor | null
  preenchido_em?: Date | string | null

  nome_completo?: string | null
  nacionalidade?: string | null
  data_nascimento?: Date | string | null
  sexo?: string | null
  profissao?: string | null
  tipo_documento?: 'cpf' | 'rg' | 'passaporte' | 'outro' | null
  numero_documento?: string | null
  logradouro?: string | null
  numero_endereco?: string | null
  complemento?: string | null
  bairro?: string | null
  cidade?: string | null
  estado?: string | null
  cep?: string | null
  endereco_estrangeiro?: boolean | null
  cmun?: string | null
  pais_residencia?: string | null
  telefone?: string | null
  email?: string | null
  motivo_viagem?: string | null
  meio_transporte?: string | null
  responsavel_posicao?: number | null
}

export class ReservaHospede {
  readonly id: string | null
  readonly reserva_id: string
  readonly hospede_id: string | null
  readonly posicao: number
  readonly ficha_status: FichaStatus
  readonly preenchido_por: FichaPreenchidaPor | null
  readonly preenchido_em: Date | null

  readonly nome_completo: string | null
  readonly nacionalidade: string | null
  readonly data_nascimento: string | null
  readonly sexo: string | null
  readonly profissao: string | null
  readonly tipo_documento: 'cpf' | 'rg' | 'passaporte' | 'outro' | null
  readonly numero_documento: string | null
  readonly logradouro: string | null
  readonly numero_endereco: string | null
  readonly complemento: string | null
  readonly bairro: string | null
  readonly cidade: string | null
  readonly estado: string | null
  readonly cep: string | null
  readonly endereco_estrangeiro: boolean
  readonly cmun: string | null
  readonly pais_residencia: string | null
  readonly telefone: string | null
  readonly email: string | null
  readonly motivo_viagem: string | null
  readonly meio_transporte: string | null
  readonly responsavel_posicao: number | null

  constructor(props: ReservaHospedeProps) {
    if (!props.reserva_id) {
      throw new ReservaValidationError('O id da reserva é obrigatório.')
    }
    if (!props.posicao || props.posicao < 1) {
      throw new ReservaValidationError(
        'A posição do hóspede deve ser maior ou igual a 1.'
      )
    }

    let nasc_str: string | null = null
    if (props.data_nascimento) {
      if (props.data_nascimento instanceof Date) {
        nasc_str = props.data_nascimento.toISOString().slice(0, 10)
      } else {
        nasc_str = props.data_nascimento.slice(0, 10)
      }
    }

    this.id = props.id
    this.reserva_id = props.reserva_id
    this.hospede_id = props.hospede_id ?? null
    this.posicao = props.posicao
    this.ficha_status = props.ficha_status || 'pendente'
    this.preenchido_por = props.preenchido_por || null
    this.preenchido_em = props.preenchido_em
      ? new Date(props.preenchido_em)
      : null

    this.nome_completo = props.nome_completo?.trim() || null
    this.nacionalidade = props.nacionalidade?.trim() || null
    this.data_nascimento = nasc_str
    this.sexo = props.sexo?.trim() || null
    this.profissao = props.profissao?.trim() || null
    this.tipo_documento = props.tipo_documento || null
    this.numero_documento = props.numero_documento?.trim() || null
    this.logradouro = props.logradouro?.trim() || null
    this.numero_endereco = props.numero_endereco?.trim() || null
    this.complemento = props.complemento?.trim() || null
    this.bairro = props.bairro?.trim() || null
    this.cidade = props.cidade?.trim() || null
    this.estado = props.estado?.trim().toUpperCase() || null
    const address_cep = normalize_address_cep({
      cep: props.cep,
      estrangeiro: props.endereco_estrangeiro,
      cmun: props.cmun,
    })
    this.cep = address_cep.cep
    this.endereco_estrangeiro = address_cep.estrangeiro
    this.cmun = address_cep.cmun
    this.pais_residencia = props.pais_residencia?.trim() || null
    this.telefone = props.telefone?.trim() || null
    this.email = props.email?.trim() || null
    this.motivo_viagem = props.motivo_viagem?.trim() || null
    this.meio_transporte = props.meio_transporte?.trim() || null
    this.responsavel_posicao = props.responsavel_posicao ?? null

    // The linked guest may be completed outside the ficha (guest registry), so
    // a pending position with a complete record counts as filled.
    if (
      this.ficha_status === 'pendente' &&
      this.hospede_id &&
      fnrh_validation.validar_ficha(this).valida
    ) {
      this.ficha_status = 'preenchida'
      this.preenchido_por ??= 'sistema'
    }
  }

  /** Virtual pending position (no pivot row yet). */
  static empty(reserva_id: string, posicao: number): ReservaHospede {
    return new ReservaHospede({
      id: null,
      reserva_id,
      hospede_id: null,
      posicao,
      ficha_status: 'pendente',
    })
  }

  get is_titular(): boolean {
    return this.posicao === 1
  }
}
