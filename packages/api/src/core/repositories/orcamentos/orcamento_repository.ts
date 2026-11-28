import type {
  DiscountType,
  NoiteCalculadaOrcamento,
  OrcamentoStatus,
} from '@hotelmind/contracts'
import type { Orcamento } from '@/core/entities/orcamento'
import type { PaginatedResult } from '@/core/repositories/pagination'

export interface CreateOrcamentoData {
  hotel_id: string
  lead_id: string
  hospede_id?: string | null
  parceiro_id?: string | null
  regime_alimentacao_id: string
  categoria_quarto_id: string
  check_in: string
  check_out: string
  quantidade_adultos: number
  quantidade_criancas?: number
  quantidade_pets?: number
  valor_total: string
  gross_total?: string
  discount_type?: DiscountType | null
  discount_value?: number | null
  discount_total?: string
  discount_authorized_by_id?: string | null
  detalhamento_noites: NoiteCalculadaOrcamento[]
  token_publico: string
  status?: OrcamentoStatus
  observacoes?: string | null
  cupom_desconto?: string | null
}

export interface UpdateOrcamentoData {
  id: string
  hotel_id: string
  /** Absent keeps the link, `null` unlinks. */
  hospede_id?: string | null
  parceiro_id?: string | null
  regime_alimentacao_id?: string
  categoria_quarto_id?: string
  check_in?: string
  check_out?: string
  quantidade_adultos?: number
  quantidade_criancas?: number
  quantidade_pets?: number
  valor_total?: string
  gross_total?: string
  discount_type?: DiscountType | null
  discount_value?: number | null
  discount_total?: string
  discount_authorized_by_id?: string | null
  detalhamento_noites?: NoiteCalculadaOrcamento[]
  status?: OrcamentoStatus
  observacoes?: string | null
  cupom_desconto?: string | null
}

export interface OrcamentoListFilter {
  pagina: number
  limite: number
  busca?: string
  parceiro_id?: string | null
  regime_alimentacao_id?: string
  categoria_quarto_id?: string
  status?: OrcamentoStatus
  data_inicio?: string
  data_fim?: string
  check_in_de?: string
  check_in_ate?: string
}

export interface IOrcamentoRepository {
  create(data: CreateOrcamentoData): Promise<Orcamento>
  update(data: UpdateOrcamentoData): Promise<Orcamento>
  delete(id: string, hotel_id: string): Promise<void>
  /**
   * `reserva` is the summary of the reservation created by the conversion.
   * In-memory fakes store it; Postgres derives it from the relation.
   */
  marcar_como_convertido(
    id: string,
    hotel_id: string,
    reserva?: { id: string; codigo: string }
  ): Promise<Orcamento>
  find_by_id(id: string, hotel_id: string): Promise<Orcamento | null>
  find_by_token_publico(token: string): Promise<Orcamento | null>
  list(
    hotel_id: string,
    filter: OrcamentoListFilter
  ): Promise<PaginatedResult<Orcamento>>
}
