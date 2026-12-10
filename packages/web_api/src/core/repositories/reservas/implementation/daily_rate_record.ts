import type { DiariaReserva } from '@hotelmind/contracts'

/** Shape of each night stored in `reservas.detalhamento_diarias`. */
export interface DailyRateRecord {
  data: string
  tarifario_id: string
  tarifario_nome: string
  vlbruto: string
  vlliquido: string
  pcdesconto: number
}

/** `valor_diaria` is the gross rate; a night without discount fields has none. */
export function to_daily_rate_record(night: DiariaReserva): DailyRateRecord {
  const gross = night.gross_value ?? night.valor_diaria

  return {
    data: night.data,
    tarifario_id: night.tarifario_id,
    tarifario_nome: night.tarifario_nome,
    vlbruto: gross,
    vlliquido: night.net_value ?? gross,
    pcdesconto: night.discount_percentage ?? 0,
  }
}

export function from_daily_rate_record(record: DailyRateRecord): DiariaReserva {
  return {
    data: record.data,
    tarifario_id: record.tarifario_id,
    tarifario_nome: record.tarifario_nome,
    valor_diaria: record.vlbruto,
    gross_value: record.vlbruto,
    discount_percentage: record.pcdesconto,
    net_value: record.vlliquido,
  }
}
