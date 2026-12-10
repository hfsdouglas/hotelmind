import type {
  DailyDiscountInput,
  DiscountType,
  GeneralDiscountInput,
} from './discount.js'
import type { PaginacaoMeta } from './grupos.js'
import type { HospedeSummary } from './hospedes.js'
import type { HotelTemaPublico } from './hotel_configuracao.js'
import type { CreateLeadPayload } from './leads.js'
import type { ParceiroResumo } from './parceiros_comerciais.js'

export interface NoiteCalculadaOrcamento {
  data: string
  tarifario_id: string
  tarifario_nome: string
  valor_diaria: string
  gross_value?: string
  discount_percentage?: number
  net_value?: string
}

export type OrcamentoStatus = 'pendente' | 'aprovado' | 'cancelado' | 'expirado'

export interface OrcamentoReservaResumo {
  id: string
  codigo: string
}

export interface Orcamento {
  id: string
  hotel_id: string
  lead_id: string
  hospede_id: string | null
  parceiro_id: string | null
  regime_alimentacao_id: string
  categoria_quarto_id: string
  check_in: string
  check_out: string
  quantidade_adultos: number
  quantidade_criancas: number
  quantidade_pets: number
  valor_total: string
  gross_total: string
  discount_type: DiscountType | null
  discount_value: number | null
  discount_total: string
  discount_authorized_by_id: string | null
  detalhamento_noites: NoiteCalculadaOrcamento[]
  token_publico: string
  status: OrcamentoStatus
  observacoes?: string | null
  cupom_desconto?: string | null
  reserva?: OrcamentoReservaResumo | null
  lead?: {
    id: string
    nome: string
    telefone: string
    email: string
  }
  hospede?: HospedeSummary | null
  parceiro?: ParceiroResumo | null
  regime_alimentacao?: {
    id: string
    titulo: string
    cor_pulseira: string
  }
  categoria_quarto?: {
    id: string
    nome: string
  }
  criado_em: string
  atualizado_em: string
}

export interface OrcamentoPublicoVisualizacao {
  token_publico: string
  hotel_nome: string
  hotel_nome_fantasia?: string
  hotel_telefone?: string
  hotel_celular?: string
  hotel_email?: string
  hotel_endereco?: {
    rua: string
    numero: string
    bairro: string
    complemento?: string | null
    cep: string
    cidade: string
    estado: string
  } | null
  tema: HotelTemaPublico | null
  check_in: string
  check_out: string
  total_noites: number
  quantidade_adultos: number
  quantidade_criancas: number
  quantidade_pets: number
  regime_alimentacao: {
    nome: string
    cor: string
    descricao?: string | null
  }
  categoria_quarto: {
    nome: string
  }
  lead_nome: string
  detalhamento_noites: NoiteCalculadaOrcamento[]
  valor_total: string
  status: OrcamentoStatus
  cupom_desconto?: string | null
  criado_em: string
}

export interface CreateOrcamentoPayload {
  regime_alimentacao_id: string
  categoria_quarto_id: string
  parceiro_id?: string | null
  check_in: string
  check_out: string
  quantidade_adultos: number
  quantidade_criancas?: number
  quantidade_pets?: number
  observacoes?: string
  cupom_desconto?: string | null
  general_discount?: GeneralDiscountInput | null
  daily_discounts?: DailyDiscountInput[]
  discount_authorization_token?: string | null
  lead_id?: string
  lead?: CreateLeadPayload
  hospede_id?: string | null
}

export interface UpdateOrcamentoPayload {
  regime_alimentacao_id?: string
  categoria_quarto_id?: string
  parceiro_id?: string | null
  check_in?: string
  check_out?: string
  quantidade_adultos?: number
  quantidade_criancas?: number
  quantidade_pets?: number
  observacoes?: string
  cupom_desconto?: string | null
  general_discount?: GeneralDiscountInput | null
  daily_discounts?: DailyDiscountInput[]
  discount_authorization_token?: string | null
  status?: OrcamentoStatus
  /** Absent keeps the link, `null` unlinks, a uuid links. */
  hospede_id?: string | null
  lead?: {
    nome?: string
    telefone?: string
    email?: string
  }
}

export interface ConverterOrcamentoPayload {
  quarto_id: string
}

export interface OrcamentoListParams {
  pagina?: number
  limite?: number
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

export interface OrcamentoListResponse {
  data: Orcamento[]
  meta: PaginacaoMeta
}
