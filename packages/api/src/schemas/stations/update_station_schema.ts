import type { z } from 'zod'
import {
  station_fields_schema,
  station_params_schema,
  station_response_schema,
} from '@/schemas/stations/station_schema'

export const update_station_params_schema = station_params_schema
export const update_station_body_schema = station_fields_schema
export const update_station_response_schema = station_response_schema

export type UpdateStationBodyInput = z.infer<typeof update_station_body_schema>
