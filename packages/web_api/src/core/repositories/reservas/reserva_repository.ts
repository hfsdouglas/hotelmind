import type {
  DescontoTipo,
  DiariaReserva,
  FichaFnrh,
  FichaPreenchidaPor,
  FichaStatus,
  ReservaListParams,
  ReservaStatus,
} from '@hotelmind/contracts'
import type { Reserva } from '@/core/entities/reserva'
import type { ReservaHospede } from '@/core/entities/reserva_hospede'
import type { PaginatedResult } from '@/core/repositories/pagination'

export interface CreateReservaData {
  hotel_id: string
  codigo: string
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
  valor_total: string
  valor_bruto_total?: string
  desconto_tipo?: DescontoTipo | null
  desconto_valor?: number | null
  valor_desconto_total?: string
  cupom_desconto?: string | null
  desconto_autorizado_por_id?: string | null
  detalhamento_diarias: DiariaReserva[]
  status?: ReservaStatus
  token_fnrh: string
  token_fnrh_ativo?: boolean
  observacoes?: string | null
  /** create throws OrcamentoNaoConversivelError if a reservation already references this orcamento_id */
  orcamento_id?: string | null
  /**
   * Pivot row of position 1 (holder), written in the same unit as the
   * reservation (RNF06): either both are stored or neither.
   */
  titular?: ReservaTitularData
}

export interface UpdateReservaData {
  titular_nome?: string
  titular_telefone?: string | null
  titular_email?: string | null
  quarto_id?: string
  regime_alimentacao_id?: string
  parceiro_id?: string | null
  parceiro_comercial_id?: string | null
  check_in?: string
  check_out?: string
  quantidade_adultos?: number
  quantidade_criancas?: number
  valor_total?: string
  valor_bruto_total?: string
  desconto_tipo?: DescontoTipo | null
  desconto_valor?: number | null
  valor_desconto_total?: string
  cupom_desconto?: string | null
  desconto_autorizado_por_id?: string | null
  detalhamento_diarias?: DiariaReserva[]
  status?: ReservaStatus
  token_fnrh?: string
  token_fnrh_ativo?: boolean
  fnrh_enviada_em?: Date | string | null
  check_in_realizado_em?: Date | null
  check_out_realizado_em?: Date | null
  observacoes?: string | null
}

export interface IReservaRepository {
  create(data: CreateReservaData): Promise<Reserva>
  update(
    id: string,
    hotel_id: string,
    data: UpdateReservaData
  ): Promise<Reserva | null>
  find_by_id(id: string, hotel_id: string): Promise<Reserva | null>
  find_by_token_fnrh(token: string): Promise<Reserva | null>
  find_conflito(
    quarto_id: string,
    check_in: string,
    check_out: string,
    ignorar_reserva_id?: string
  ): Promise<boolean>
  find_conflitos_por_quartos(
    quartos_ids: string[],
    check_in: string,
    check_out: string,
    ignorar_reserva_id?: string
  ): Promise<string[]>
  list(
    hotel_id: string,
    params: ReservaListParams
  ): Promise<PaginatedResult<Reserva>>
  gerar_proximo_codigo(hotel_id: string): Promise<string>
  create_log(
    reserva_id: string,
    hotel_id: string,
    dados_reserva: Record<string, unknown>,
    user_id?: string | null
  ): Promise<void>
  create_status_historico(
    reserva_id: string,
    status_anterior: string | null,
    status_novo: string,
    user_id?: string | null
  ): Promise<void>
}

/** A pivot row (`reservas_hospedes`): the reservation ↔ guest link. */
export interface CreateReservaHospedeData {
  hotel_id: string
  reserva_id: string
  hospede_id: string
  posicao: number
  ficha_status: FichaStatus
  preenchido_por: FichaPreenchidaPor | null
  preenchido_em: Date | null
  motivo_viagem?: string | null
  meio_transporte?: string | null
  responsavel_posicao?: number | null
}

/** Holder pivot row (position 1) created together with the reservation. */
export type ReservaTitularData = Omit<
  CreateReservaHospedeData,
  'hotel_id' | 'reserva_id' | 'posicao'
>

/** Creates or updates the pivot row of a position (stay data + status). */
export interface UpsertFichaData {
  hospede_id: string
  ficha_status: FichaStatus
  preenchido_por: FichaPreenchidaPor | null
  preenchido_em: Date | null
  motivo_viagem?: string | null
  meio_transporte?: string | null
  responsavel_posicao?: number | null
}

/**
 * Pivot repository. Reads compose each row with the guest record and its
 * address (`ReservaHospede` view); every method is scoped by `hotel_id`.
 */
export interface IReservaHospedeRepository {
  create(data: CreateReservaHospedeData): Promise<ReservaHospede>
  /** Only the stored rows (virtual positions come from `Reserva.posicoes_hospedes`). */
  find_by_reserva_id(
    hotel_id: string,
    reserva_id: string
  ): Promise<ReservaHospede[]>
  find_by_reserva_and_posicao(
    hotel_id: string,
    reserva_id: string,
    posicao: number
  ): Promise<ReservaHospede | null>
  upsert_ficha(
    hotel_id: string,
    reserva_id: string,
    posicao: number,
    data: UpsertFichaData
  ): Promise<ReservaHospede>
  /** Deletes the rows with `posicao > total`. */
  remove_above(
    hotel_id: string,
    reserva_id: string,
    total: number
  ): Promise<void>
  /** Personal + address fields of a guest of the hotel, as a ficha (or null). */
  find_hospede_ficha(
    hotel_id: string,
    hospede_id: string
  ): Promise<Partial<FichaFnrh> | null>
}
