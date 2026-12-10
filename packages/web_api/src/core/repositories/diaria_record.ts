import type { DiariaReserva } from '@hotelmind/contracts'

/** Stored shape of each night (`detalhamento_diarias`, `detalhamento_noites`). */
export interface DiariaRecord {
  data: string
  tarifario_id: string
  tarifario_nome: string
  vlbruto: string
  vlliquido: string
  pcdesconto: number
}

/** `valor_diaria` is the gross rate; a night without discount fields has none. */
export function to_diaria_record(noite: DiariaReserva): DiariaRecord {
  const bruto = noite.vlbruto ?? noite.valor_diaria

  return {
    data: noite.data,
    tarifario_id: noite.tarifario_id,
    tarifario_nome: noite.tarifario_nome,
    vlbruto: bruto,
    vlliquido: noite.vlliquido ?? bruto,
    pcdesconto: noite.pcdesconto ?? 0,
  }
}

export function from_diaria_record(record: DiariaRecord): DiariaReserva {
  return {
    data: record.data,
    tarifario_id: record.tarifario_id,
    tarifario_nome: record.tarifario_nome,
    valor_diaria: record.vlbruto,
    vlbruto: record.vlbruto,
    pcdesconto: record.pcdesconto,
    vlliquido: record.vlliquido,
  }
}
