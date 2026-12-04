import type { z } from 'zod'
import {
  station_fields_schema,
  station_response_schema,
} from '@/schemas/stations/station_schema'

export const create_station_body_schema = station_fields_schema.partial({
  mapa_colunas: true,
  mapa_linhas: true,
  mesas: true,
})
export const create_station_response_schema = station_response_schema

export type CreateStationBodyInput = z.infer<typeof create_station_body_schema>
