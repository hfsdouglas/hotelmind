/** Item of `GET /feriados/v1/{ano}` (BrasilAPI `Holiday`). */
export interface BrasilApiHoliday {
  /** `YYYY-MM-DD`. */
  date: string
  type: string
  name: string
  fullName?: string
}
