import type {
  DiningTableInput,
  DiningTableShape,
  Station,
  StationUpdateInput,
} from '@hotelmind/contracts'
import { z } from 'zod'
import { fits } from '@/components/stations/station_map_geometry'

export const DEFAULT_MAP_COLUMNS = 20
export const DEFAULT_MAP_ROWS = 12
export const MAP_COLUMNS_RANGE = { min: 8, max: 60 } as const
export const MAP_ROWS_RANGE = { min: 6, max: 40 } as const

export const DINING_TABLE_SHAPE_OPTIONS: {
  value: DiningTableShape
  label: string
}[] = [
  { value: 'QUADRADA', label: 'Quadrada' },
  { value: 'REDONDA', label: 'Redonda' },
  { value: 'RETANGULAR', label: 'Retangular' },
]

/** Dining table dialog: identification, seats and shape (RF08). */
export const diningTableFormSchema = z.object({
  identificacao: z
    .string()
    .trim()
    .min(1, 'Informe a identificação da mesa.')
    .max(20, 'A identificação deve ter no máximo 20 caracteres.'),
  lugares: z.coerce
    .number({ invalid_type_error: 'Informe os lugares.' })
    .int('Informe um número inteiro.')
    .min(1, 'Mínimo de 1 lugar.')
    .max(20, 'Máximo de 20 lugares.'),
  formato: z.enum(['QUADRADA', 'REDONDA', 'RETANGULAR']),
})

export type DiningTableFormData = z.infer<typeof diningTableFormSchema>

function dimension(range: { min: number; max: number }, label: string) {
  return z.coerce
    .number({ invalid_type_error: `Informe as ${label}.` })
    .int('Informe um número inteiro.')
    .min(range.min, `Mínimo de ${range.min} ${label}.`)
    .max(range.max, `Máximo de ${range.max} ${label}.`)
}

/** Station form: data block + the full table set of the map (RF02, RF05). */
export const stationFormSchema = z
  .object({
    descricao: z
      .string()
      .trim()
      .min(1, 'Informe a descrição.')
      .max(100, 'A descrição deve ter no máximo 100 caracteres.'),
    mapa_colunas: dimension(MAP_COLUMNS_RANGE, 'colunas'),
    mapa_linhas: dimension(MAP_ROWS_RANGE, 'linhas'),
    mesas: z.array(z.custom<DiningTableInput>()),
  })
  .superRefine((data, ctx) => {
    const wide = data.mesas.some(
      mesa => !fits(mesa, data.mapa_colunas, Number.MAX_SAFE_INTEGER)
    )
    const tall = data.mesas.some(
      mesa => !fits(mesa, Number.MAX_SAFE_INTEGER, data.mapa_linhas)
    )
    if (wide) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mapa_colunas'],
        message: 'Há mesas fora do mapa com estas colunas.',
      })
    }
    if (tall) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mapa_linhas'],
        message: 'Há mesas fora do mapa com estas linhas.',
      })
    }
  })

export type StationFormData = z.infer<typeof stationFormSchema>

export function to_station_form_values(station?: Station): StationFormData {
  return {
    descricao: station?.descricao ?? '',
    mapa_colunas: station?.mapa_colunas ?? DEFAULT_MAP_COLUMNS,
    mapa_linhas: station?.mapa_linhas ?? DEFAULT_MAP_ROWS,
    mesas: station?.mesas.map(mesa => ({ ...mesa })) ?? [],
  }
}

export function to_station_input(data: StationFormData): StationUpdateInput {
  return {
    descricao: data.descricao,
    mapa_colunas: data.mapa_colunas,
    mapa_linhas: data.mapa_linhas,
    mesas: data.mesas,
  }
}
