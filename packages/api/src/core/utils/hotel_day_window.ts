/**
 * Hotels run on a fixed America/Sao_Paulo offset (-03:00, no DST). Per-hotel
 * time zones are out of scope.
 */
const HOTEL_UTC_OFFSET_HOURS = -3
const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

export interface DayWindow {
  /** Inclusive start: `date` 00:00 in the hotel time zone. */
  start: Date
  /** Exclusive end: `date + 1` 00:00 in the hotel time zone. */
  end: Date
}

/** `[date 00:00-03:00, date+1 00:00-03:00)` for a `YYYY-MM-DD` date. */
export function hotel_day_window(date: string): DayWindow {
  const utc_midnight = Date.parse(`${date}T00:00:00.000Z`)
  const start = new Date(utc_midnight - HOTEL_UTC_OFFSET_HOURS * HOUR_MS)
  return { start, end: new Date(start.getTime() + DAY_MS) }
}

/** Today's `YYYY-MM-DD` in the hotel time zone. */
export function today_in_hotel_timezone(now: Date = new Date()): string {
  return new Date(now.getTime() + HOTEL_UTC_OFFSET_HOURS * HOUR_MS)
    .toISOString()
    .slice(0, 10)
}
