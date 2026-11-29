import type { HolidaysResponse } from '@hotelmind/contracts'
import { api } from '@/lib/axios'

export const holidaysService = {
  /** National holidays of `year`, ordered by date (hotel JWT). */
  list: (year: number) =>
    api.get<HolidaysResponse>(`/holidays/${year}`).then(r => r.data),
}
