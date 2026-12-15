import type { UF } from '@/app/types/uf'

/** Códido do IBGE e UTC offset de cada estado.  */
export const UFS = {
  AC: { codigo: '12', offset: -5 },
  AL: { codigo: '27', offset: -3 },
  AM: { codigo: '13', offset: -4 },
  AP: { codigo: '16', offset: -3 },
  BA: { codigo: '29', offset: -3 },
  CE: { codigo: '23', offset: -3 },
  DF: { codigo: '53', offset: -3 },
  ES: { codigo: '32', offset: -3 },
  GO: { codigo: '52', offset: -3 },
  MA: { codigo: '21', offset: -3 },
  MG: { codigo: '31', offset: -3 },
  MS: { codigo: '50', offset: -4 },
  MT: { codigo: '51', offset: -4 },
  PA: { codigo: '15', offset: -3 },
  PB: { codigo: '25', offset: -3 },
  PE: { codigo: '26', offset: -3 },
  PI: { codigo: '22', offset: -3 },
  PR: { codigo: '41', offset: -3 },
  RJ: { codigo: '33', offset: -3 },
  RN: { codigo: '24', offset: -3 },
  RO: { codigo: '11', offset: -4 },
  RR: { codigo: '14', offset: -4 },
  RS: { codigo: '43', offset: -3 },
  SC: { codigo: '42', offset: -3 },
  SE: { codigo: '28', offset: -3 },
  SP: { codigo: '35', offset: -3 },
  TO: { codigo: '17', offset: -3 },
} as const

export function is_uf(value: string): value is UF {
  return Object.hasOwn(UFS, value)
}

/** `AAAA-MM-DDThh:mm:ss-03:00` na hora local do estado. */
export function format_data_hora(date: Date, uf: UF): string {
  const { offset } = UFS[uf]

  const local = new Date(date.getTime() + offset * 3_600_000)
  const hours = String(Math.abs(offset)).padStart(2, '0')

  return `${local.toISOString().slice(0, 19)}-${hours}:00`
}
