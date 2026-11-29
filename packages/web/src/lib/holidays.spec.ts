import type { Holiday } from '@hotelmind/contracts'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { index_holidays_by_date, to_iso_date, years_in_range } from './holidays'

// CA11 / RNF01: dates must be compared in local time, never as UTC midnight.
beforeAll(() => {
  vi.stubEnv('TZ', 'America/Sao_Paulo')
})

afterAll(() => {
  vi.unstubAllEnvs()
})

describe('to_iso_date', () => {
  it('runs under UTC-3 (sanity check for the timezone cases)', () => {
    expect(new Date(2026, 3, 21).getTimezoneOffset()).toBe(180)
  })

  it('formats a local date as YYYY-MM-DD with zero padding', () => {
    expect(to_iso_date(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('keeps the local day at local midnight in UTC-3 (CA11)', () => {
    expect(to_iso_date(new Date(2026, 3, 21, 0, 0, 0))).toBe('2026-04-21')
  })

  it('keeps the local day late at night, when UTC is already the next day', () => {
    expect(to_iso_date(new Date(2026, 3, 21, 23, 30))).toBe('2026-04-21')
  })

  it('keeps the local day on New Year’s Eve night in UTC-3', () => {
    expect(to_iso_date(new Date(2026, 11, 31, 22, 0))).toBe('2026-12-31')
  })
})

describe('years_in_range', () => {
  it('returns a single year when the range is inside one year', () => {
    expect(years_in_range(new Date(2026, 3, 1), new Date(2026, 3, 30))).toEqual(
      [2026]
    )
  })

  it('returns both years when the range crosses the new year (RF05, CA07)', () => {
    expect(
      years_in_range(new Date(2026, 11, 30), new Date(2027, 0, 5))
    ).toEqual([2026, 2027])
  })

  it('returns every year of a range spanning more than two years', () => {
    expect(years_in_range(new Date(2026, 5, 1), new Date(2028, 1, 1))).toEqual([
      2026, 2027, 2028,
    ])
  })

  it('returns the year when start and end are the same day', () => {
    expect(years_in_range(new Date(2026, 4, 1), new Date(2026, 4, 1))).toEqual([
      2026,
    ])
  })

  it('uses the local year of a late-night 31/12 (not the UTC year)', () => {
    expect(
      years_in_range(new Date(2026, 11, 1), new Date(2026, 11, 31, 23, 0))
    ).toEqual([2026])
  })
})

describe('index_holidays_by_date', () => {
  const NEW_YEAR: Holiday = {
    date: '2027-01-01',
    name: 'Confraternização Universal',
    type: 'national',
  }
  const CHRISTMAS: Holiday = {
    date: '2026-12-25',
    name: 'Natal',
    type: 'national',
  }

  it('maps each YYYY-MM-DD date to its holiday', () => {
    const index = index_holidays_by_date([CHRISTMAS, NEW_YEAR])

    expect(index.get('2026-12-25')).toEqual(CHRISTMAS)
    expect(index.get('2027-01-01')).toEqual(NEW_YEAR)
    expect(index.size).toBe(2)
  })

  it('returns an empty map for an empty list', () => {
    expect(index_holidays_by_date([]).size).toBe(0)
  })

  it('finds the holiday by the local date of a Date (CA11)', () => {
    const index = index_holidays_by_date([
      { date: '2026-04-21', name: 'Tiradentes', type: 'national' },
    ])

    expect(index.get(to_iso_date(new Date(2026, 3, 21)))?.name).toBe(
      'Tiradentes'
    )
    expect(index.has(to_iso_date(new Date(2026, 3, 20)))).toBe(false)
  })
})
