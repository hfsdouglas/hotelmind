import { randomUUID } from 'node:crypto'
import type {
  FichaFnrh,
  FichaPreenchidaPor,
  FichaStatus,
  ReservaListParams,
  ReservaStatus,
} from '@hotelmind/contracts'
import { Reserva } from '@/core/entities/reserva'
import { ReservaHospede } from '@/core/entities/reserva_hospede'
import { OrcamentoNaoConversivelError } from '@/core/errors/orcamento_errors'
import type { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import type { PaginatedResult } from '@/core/repositories/pagination'
import type {
  CreateReservaData,
  CreateReservaHospedeData,
  IReservaHospedeRepository,
  IReservaRepository,
  UpdateReservaData,
  UpsertFichaData,
} from '@/core/repositories/reservas/reserva_repository'
import { computeObjectSha256 } from '@/core/utils/canonical_hash'
import { extract_hotel_prefix } from '@/core/utils/hotel_code'

/** A stored pivot row: only the link, the ficha state and the stay data. */
export interface StoredReservaHospede {
  id: string
  hotel_id: string
  reserva_id: string
  hospede_id: string
  posicao: number
  ficha_status: FichaStatus
  preenchido_por: FichaPreenchidaPor | null
  preenchido_em: Date | null
  motivo_viagem: string | null
  meio_transporte: string | null
  responsavel_posicao: number | null
}

export class InMemoryReservaHospedeRepository
  implements IReservaHospedeRepository
{
  /** Pivot rows as stored (no personal data: it lives in the guest record). */
  public items: StoredReservaHospede[] = []

  /**
   * Reads compose each row with the guest record and address, like the
   * Prisma include. Use cases must receive the same `guests` instance.
   */
  constructor(
    private readonly guest_addresses?: InMemoryGuestAddressRepository,
    private readonly guests: InMemoryGuestRepository = new InMemoryGuestRepository()
  ) {}

  async find_guest_ficha(
    hotel_id: string,
    hospede_id: string
  ): Promise<Partial<FichaFnrh> | null> {
    const guest = await this.guests.find_by_id(hotel_id, hospede_id)
    if (!guest) return null
    const address = this.guest_addresses?.get(hospede_id) ?? null
    return {
      nome_completo: guest.nome_completo,
      nacionalidade: guest.nacionalidade,
      data_nascimento: guest.data_nascimento,
      sexo: guest.sexo,
      profissao: guest.profissao,
      tipo_documento: guest.tipo_documento,
      numero_documento: guest.numero_documento,
      telefone: guest.telefone,
      email: guest.email,
      logradouro: address?.logradouro ?? null,
      numero_endereco: address?.numero_endereco ?? null,
      complemento: address?.complemento ?? null,
      bairro: address?.bairro ?? null,
      cidade: address?.cidade ?? null,
      estado: address?.estado ?? null,
      cep: address?.cep ?? null,
      endereco_estrangeiro: address?.estrangeiro ?? false,
      cmun: address?.cmun ?? null,
      pais_residencia: address?.pais_residencia ?? null,
    }
  }

  private async compose(row: StoredReservaHospede): Promise<ReservaHospede> {
    const ficha = await this.find_guest_ficha(row.hotel_id, row.hospede_id)
    return new ReservaHospede({
      ...ficha,
      id: row.id,
      reserva_id: row.reserva_id,
      hospede_id: row.hospede_id,
      posicao: row.posicao,
      ficha_status: row.ficha_status,
      preenchido_por: row.preenchido_por,
      preenchido_em: row.preenchido_em,
      motivo_viagem: row.motivo_viagem,
      meio_transporte: row.meio_transporte,
      responsavel_posicao: row.responsavel_posicao,
    })
  }

  async create(data: CreateReservaHospedeData): Promise<ReservaHospede> {
    const row: StoredReservaHospede = {
      id: randomUUID(),
      hotel_id: data.hotel_id,
      reserva_id: data.reserva_id,
      hospede_id: data.hospede_id,
      posicao: data.posicao,
      ficha_status: data.ficha_status,
      preenchido_por: data.preenchido_por,
      preenchido_em: data.preenchido_em,
      motivo_viagem: data.motivo_viagem ?? null,
      meio_transporte: data.meio_transporte ?? null,
      responsavel_posicao: data.responsavel_posicao ?? null,
    }
    this.items.push(row)
    return this.compose(row)
  }

  async find_by_reserva_id(
    hotel_id: string,
    reserva_id: string
  ): Promise<ReservaHospede[]> {
    const rows = this.items
      .filter(h => h.hotel_id === hotel_id && h.reserva_id === reserva_id)
      .sort((a, b) => a.posicao - b.posicao)
    return Promise.all(rows.map(row => this.compose(row)))
  }

  async find_by_reserva_and_posicao(
    hotel_id: string,
    reserva_id: string,
    posicao: number
  ): Promise<ReservaHospede | null> {
    const row = this.items.find(
      h =>
        h.hotel_id === hotel_id &&
        h.reserva_id === reserva_id &&
        h.posicao === posicao
    )
    return row ? this.compose(row) : null
  }

  async upsert_ficha(
    hotel_id: string,
    reserva_id: string,
    posicao: number,
    data: UpsertFichaData
  ): Promise<ReservaHospede> {
    const index = this.items.findIndex(
      h =>
        h.hotel_id === hotel_id &&
        h.reserva_id === reserva_id &&
        h.posicao === posicao
    )
    const current = index === -1 ? null : this.items[index]
    const row: StoredReservaHospede = {
      id: current?.id ?? randomUUID(),
      hotel_id,
      reserva_id,
      hospede_id: data.hospede_id,
      posicao,
      ficha_status: data.ficha_status,
      preenchido_por: data.preenchido_por,
      preenchido_em: data.preenchido_em,
      motivo_viagem:
        data.motivo_viagem !== undefined
          ? data.motivo_viagem
          : (current?.motivo_viagem ?? null),
      meio_transporte:
        data.meio_transporte !== undefined
          ? data.meio_transporte
          : (current?.meio_transporte ?? null),
      responsavel_posicao:
        data.responsavel_posicao !== undefined
          ? data.responsavel_posicao
          : (current?.responsavel_posicao ?? null),
    }
    if (index === -1) this.items.push(row)
    else this.items[index] = row
    return this.compose(row)
  }

  async remove_above(
    hotel_id: string,
    reserva_id: string,
    total: number
  ): Promise<void> {
    this.items = this.items.filter(
      h =>
        !(
          h.hotel_id === hotel_id &&
          h.reserva_id === reserva_id &&
          h.posicao > total
        )
    )
  }
}

export class InMemoryReservaRepository implements IReservaRepository {
  public items: Reserva[] = []
  public historico: Array<{
    id: string
    reserva_id: string
    status_anterior: string | null
    status_novo: string
    user_id: string | null
    created_at: Date
  }> = []
  public logs: Array<{
    id: string
    reserva_id: string
    hotel_id: string
    user_id: string | null
    dados_hash: string
    dados_reserva: Record<string, unknown>
    created_at: Date
  }> = []
  private hotel_names = new Map<string, string>()

  set_hotel_name(hotel_id: string, name: string) {
    this.hotel_names.set(hotel_id, name)
  }

  constructor(
    private readonly hospedes_repo?: InMemoryReservaHospedeRepository
  ) {}

  private is_active_status(status: ReservaStatus): boolean {
    return (
      status === 'a_confirmar' ||
      status === 'confirmada' ||
      status === 'check_in' ||
      status === 'check_out'
    )
  }

  async create(data: CreateReservaData): Promise<Reserva> {
    if (
      data.orcamento_id &&
      this.items.some(r => r.orcamento_id === data.orcamento_id)
    ) {
      throw new OrcamentoNaoConversivelError()
    }
    const now = new Date()
    const reserva = new Reserva({
      id: randomUUID(),
      hotel_id: data.hotel_id,
      codigo: data.codigo,
      titular_nome: data.titular_nome,
      titular_telefone: data.titular_telefone,
      titular_email: data.titular_email,
      quarto_id: data.quarto_id,
      regime_alimentacao_id: data.regime_alimentacao_id,
      parceiro_comercial_id: data.parceiro_comercial_id,
      check_in: data.check_in,
      check_out: data.check_out,
      quantidade_adultos: data.quantidade_adultos,
      quantidade_criancas: data.quantidade_criancas ?? 0,
      valor_total: data.valor_total,
      gross_total: data.gross_total,
      discount_type: data.discount_type,
      discount_value: data.discount_value,
      discount_total: data.discount_total,
      coupon_code: data.coupon_code,
      discount_authorized_by_id: data.discount_authorized_by_id,
      detalhamento_diarias: data.detalhamento_diarias,
      status: data.status ?? 'a_confirmar',
      token_fnrh: data.token_fnrh,
      token_fnrh_ativo: data.token_fnrh_ativo ?? true,
      observacoes: data.observacoes,
      orcamento_id: data.orcamento_id ?? null,
      created_at: now,
      updated_at: now,
    })

    this.items.push(reserva)
    if (data.titular && this.hospedes_repo) {
      await this.hospedes_repo.create({
        ...data.titular,
        hotel_id: reserva.hotel_id,
        reserva_id: reserva.id,
        posicao: 1,
      })
    }
    return reserva
  }

  async update(
    id: string,
    hotel_id: string,
    data: UpdateReservaData
  ): Promise<Reserva | null> {
    const index = this.items.findIndex(
      r => r.id === id && r.hotel_id === hotel_id
    )
    if (index === -1) return null

    const current = this.items[index]
    const updated = new Reserva({
      id: current.id,
      hotel_id: current.hotel_id,
      codigo: current.codigo,
      titular_nome: data.titular_nome ?? current.titular_nome,
      titular_telefone:
        data.titular_telefone !== undefined
          ? data.titular_telefone
          : current.titular_telefone,
      titular_email:
        data.titular_email !== undefined
          ? data.titular_email
          : current.titular_email,
      quarto_id: data.quarto_id ?? current.quarto_id,
      regime_alimentacao_id:
        data.regime_alimentacao_id ?? current.regime_alimentacao_id,
      parceiro_comercial_id:
        data.parceiro_comercial_id !== undefined
          ? data.parceiro_comercial_id
          : current.parceiro_comercial_id,
      check_in: data.check_in ?? current.check_in,
      check_out: data.check_out ?? current.check_out,
      quantidade_adultos: data.quantidade_adultos ?? current.quantidade_adultos,
      quantidade_criancas:
        data.quantidade_criancas ?? current.quantidade_criancas,
      valor_total: data.valor_total ?? current.valor_total,
      gross_total:
        data.gross_total ??
        (data.valor_total !== undefined ? undefined : current.gross_total),
      discount_type:
        data.discount_type !== undefined
          ? data.discount_type
          : current.discount_type,
      discount_value:
        data.discount_value !== undefined
          ? data.discount_value
          : current.discount_value,
      discount_total:
        data.discount_total ??
        (data.valor_total !== undefined ? undefined : current.discount_total),
      coupon_code:
        data.coupon_code !== undefined ? data.coupon_code : current.coupon_code,
      discount_authorized_by_id:
        data.discount_authorized_by_id !== undefined
          ? data.discount_authorized_by_id
          : current.discount_authorized_by_id,
      detalhamento_diarias:
        data.detalhamento_diarias ?? current.detalhamento_diarias,
      status: data.status ?? current.status,
      token_fnrh: data.token_fnrh ?? current.token_fnrh,
      token_fnrh_ativo:
        data.token_fnrh_ativo !== undefined
          ? data.token_fnrh_ativo
          : current.token_fnrh_ativo,
      fnrh_enviada_em:
        data.fnrh_enviada_em !== undefined
          ? data.fnrh_enviada_em
          : current.fnrh_enviada_em,
      check_in_realizado_em:
        data.check_in_realizado_em !== undefined
          ? data.check_in_realizado_em
          : current.check_in_realizado_em,
      check_out_realizado_em:
        data.check_out_realizado_em !== undefined
          ? data.check_out_realizado_em
          : current.check_out_realizado_em,
      observacoes:
        data.observacoes !== undefined ? data.observacoes : current.observacoes,
      orcamento_id: current.orcamento_id,
      quarto: current.quarto,
      regime_alimentacao: current.regime_alimentacao,
      parceiro_comercial: current.parceiro_comercial,
      hospedes: current.hospedes,
      created_at: current.created_at,
      updated_at: new Date(),
    })

    this.items[index] = updated
    return updated
  }

  async find_by_id(id: string, hotel_id: string): Promise<Reserva | null> {
    const item = this.items.find(
      r => (r.id === id || r.codigo === id) && r.hotel_id === hotel_id
    )
    if (!item) return null

    if (this.hospedes_repo) {
      const hospedes = await this.hospedes_repo.find_by_reserva_id(
        item.hotel_id,
        item.id
      )
      return new Reserva({
        ...item,
        hospedes,
      })
    }
    return item
  }

  async find_by_token_fnrh(token: string): Promise<Reserva | null> {
    const item = this.items.find(r => r.token_fnrh === token)
    if (!item) return null

    if (this.hospedes_repo) {
      const hospedes = await this.hospedes_repo.find_by_reserva_id(
        item.hotel_id,
        item.id
      )
      return new Reserva({
        ...item,
        hospedes,
      })
    }
    return item
  }

  async find_conflito(
    quarto_id: string,
    check_in: string,
    check_out: string,
    ignorar_reserva_id?: string
  ): Promise<boolean> {
    return this.items.some(r => {
      if (r.quarto_id !== quarto_id) return false
      if (ignorar_reserva_id && r.id === ignorar_reserva_id) return false
      if (!this.is_active_status(r.status)) return false

      // Overlap semiaberto [check_in, check_out)
      return check_in < r.check_out && check_out > r.check_in
    })
  }

  async find_conflitos_por_quartos(
    quartos_ids: string[],
    check_in: string,
    check_out: string,
    ignorar_reserva_id?: string
  ): Promise<string[]> {
    const ocupados = new Set<string>()

    for (const r of this.items) {
      if (!quartos_ids.includes(r.quarto_id)) continue
      if (ignorar_reserva_id && r.id === ignorar_reserva_id) continue
      if (!this.is_active_status(r.status)) continue

      if (check_in < r.check_out && check_out > r.check_in) {
        ocupados.add(r.quarto_id)
      }
    }

    return Array.from(ocupados)
  }

  async list(
    hotel_id: string,
    params: ReservaListParams
  ): Promise<PaginatedResult<Reserva>> {
    const pagina = params.pagina && params.pagina > 0 ? params.pagina : 1
    const limite = params.limite && params.limite > 0 ? params.limite : 10

    let filtered = this.items.filter(r => r.hotel_id === hotel_id)

    if (params.status) {
      filtered = filtered.filter(r => r.status === params.status)
    }

    if (params.quarto_id) {
      filtered = filtered.filter(r => r.quarto_id === params.quarto_id)
    }

    if (params.regime_alimentacao_id) {
      filtered = filtered.filter(
        r => r.regime_alimentacao_id === params.regime_alimentacao_id
      )
    }

    if (params.parceiro_comercial_id) {
      filtered = filtered.filter(
        r => r.parceiro_comercial_id === params.parceiro_comercial_id
      )
    }

    const { check_in_de, check_in_ate } = params
    if (check_in_de) {
      filtered = filtered.filter(r => r.check_in >= check_in_de)
    }

    if (check_in_ate) {
      filtered = filtered.filter(r => r.check_in <= check_in_ate)
    }

    if (params.busca) {
      const q = params.busca.toLowerCase().trim()
      // Like Postgres: código, titular or the name of any linked guest
      // (pivot → guest record).
      const guest_matches = new Set<string>()
      if (this.hospedes_repo) {
        for (const r of filtered) {
          const rows = await this.hospedes_repo.find_by_reserva_id(
            r.hotel_id,
            r.id
          )
          if (rows.some(h => h.nome_completo?.toLowerCase().includes(q))) {
            guest_matches.add(r.id)
          }
        }
      }
      filtered = filtered.filter(
        r =>
          r.codigo.toLowerCase().includes(q) ||
          r.titular_nome.toLowerCase().includes(q) ||
          guest_matches.has(r.id)
      )
    }

    filtered.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())

    const total = filtered.length
    const offset = (pagina - 1) * limite
    const paginated = filtered.slice(offset, offset + limite)

    // Enrich hospedes if available
    const enriched = await Promise.all(
      paginated.map(async item => {
        if (this.hospedes_repo) {
          const hospedes = await this.hospedes_repo.find_by_reserva_id(
            item.hotel_id,
            item.id
          )
          return new Reserva({
            ...item,
            hospedes,
          })
        }
        return item
      })
    )

    return {
      data: enriched,
      meta: {
        total,
        pagina,
        limite,
        ultima_pagina: Math.max(1, Math.ceil(total / limite)),
      },
    }
  }

  async gerar_proximo_codigo(hotel_id: string): Promise<string> {
    const do_hotel = this.items.filter(r => r.hotel_id === hotel_id)
    const proximo = do_hotel.length + 1
    const name = this.hotel_names.get(hotel_id) || 'Furnaspark Resort'
    const prefix = extract_hotel_prefix(name)
    return `${prefix}-${String(proximo).padStart(6, '0')}`
  }

  async create_log(
    reserva_id: string,
    hotel_id: string,
    dados_reserva: Record<string, unknown>,
    user_id?: string | null
  ): Promise<void> {
    const hash = computeObjectSha256(dados_reserva)
    const logsReserva = this.logs.filter(l => l.reserva_id === reserva_id)
    const ultimoLog = logsReserva[logsReserva.length - 1]
    if (ultimoLog && ultimoLog.dados_hash === hash) {
      return
    }
    this.logs.push({
      id: randomUUID(),
      reserva_id,
      hotel_id,
      user_id: user_id ?? null,
      dados_hash: hash,
      dados_reserva,
      created_at: new Date(),
    })
  }

  async create_status_historico(
    reserva_id: string,
    status_anterior: string | null,
    status_novo: string,
    user_id?: string | null
  ): Promise<void> {
    this.historico.push({
      id: randomUUID(),
      reserva_id,
      status_anterior,
      status_novo,
      user_id: user_id ?? null,
      created_at: new Date(),
    })
    const reserva = this.items.find(r => r.id === reserva_id)
    if (reserva) {
      await this.create_log(
        reserva_id,
        reserva.hotel_id,
        { status_anterior, status: status_novo },
        user_id
      )
    }
  }
}
