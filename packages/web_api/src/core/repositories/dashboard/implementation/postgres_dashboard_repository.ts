import type { DB } from '@/lib/prisma'
import type {
  ActiveRoomRow,
  IDashboardRepository,
  OccupyingReservationRow,
  RealizedKind,
} from '../dashboard.repository'

const OCCUPYING_STATUSES = [
  'a_confirmar',
  'confirmada',
  'check_in',
  'check_out',
]

function to_db_date(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`)
}

export class PostgresDashboardRepository implements IDashboardRepository {
  constructor(private readonly prisma: DB) {}

  async count_realized(
    hotel_id: string,
    kind: RealizedKind,
    start: Date,
    end: Date
  ): Promise<number> {
    const range = { gte: start, lt: end }
    return this.prisma.reserva.count({
      where:
        kind === 'check_in'
          ? { hotel_id, check_in_realizado_em: range }
          : { hotel_id, check_out_realizado_em: range },
    })
  }

  async find_occupying_reservations(
    hotel_id: string,
    date: string
  ): Promise<OccupyingReservationRow[]> {
    const day = to_db_date(date)
    const rows = await this.prisma.reserva.findMany({
      where: {
        hotel_id,
        status: { in: OCCUPYING_STATUSES },
        check_in: { lte: day },
        check_out: { gt: day },
      },
      select: {
        id: true,
        quarto_id: true,
        regime_alimentacao_id: true,
        qtd_adultos: true,
        qtd_criancas: true,
        regime_alimentacao: { select: { titulo: true, cor_pulseira: true } },
      },
    })

    return rows.map(row => ({
      reserva_id: row.id,
      quarto_id: row.quarto_id,
      regime_id: row.regime_alimentacao_id,
      regime_titulo: row.regime_alimentacao.titulo,
      regime_cor_pulseira: row.regime_alimentacao.cor_pulseira,
      quantidade_adultos: row.qtd_adultos,
      quantidade_criancas: row.qtd_criancas,
    }))
  }

  async count_confirmed_arrivals(
    hotel_id: string,
    date: string
  ): Promise<number> {
    return this.prisma.reserva.count({
      where: { hotel_id, status: 'confirmada', check_in: to_db_date(date) },
    })
  }

  async find_active_rooms(hotel_id: string): Promise<ActiveRoomRow[]> {
    const rows = await this.prisma.quarto.findMany({
      where: { hotel_id, status: 'S' },
      select: {
        id: true,
        categoria_id: true,
        categoria: { select: { nome: true, status: true } },
      },
    })

    return rows.map(row => ({
      quarto_id: row.id,
      categoria_id: row.categoria_id,
      categoria_nome: row.categoria.nome,
      categoria_ativa: row.categoria.status === 'S',
    }))
  }
}
