/** National holiday (BrasilAPI `GET /feriados/v1/{ano}`), public data. */
export interface Holiday {
  /** Local date, `YYYY-MM-DD`. */
  date: string
  name: string
  /** Provider classification (e.g. `national`). */
  type: string
}

/** Response of `GET /holidays/:year`, ordered by `date` ascending. */
export interface HolidaysResponse {
  data: Holiday[]
}
