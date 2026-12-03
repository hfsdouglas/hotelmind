import type { Holiday } from '@hotelmind/contracts'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  HolidayServiceUnavailableError,
  HolidayYearInvalidError,
} from '@/core/errors/holiday_errors'
import { InMemoryHolidayLookupRepository } from '@/core/repositories/holidays/in-memory/in_memory_holiday_lookup_repository'
import { ListHolidaysUseCase } from './list_holidays_use_case'

const CHRISTMAS: Holiday = {
  date: '2026-12-25',
  name: 'Natal',
  type: 'national',
}
const NEW_YEAR: Holiday = {
  date: '2026-01-01',
  name: 'Confraternização Universal',
  type: 'national',
}
const TIRADENTES: Holiday = {
  date: '2026-04-21',
  name: 'Tiradentes',
  type: 'national',
}

describe('ListHolidaysUseCase', () => {
  let repo: InMemoryHolidayLookupRepository
  let use_case: ListHolidaysUseCase

  beforeEach(() => {
    repo = new InMemoryHolidayLookupRepository()
    use_case = new ListHolidaysUseCase(repo)
  })

  describe('success (CA01)', () => {
    it('returns the holidays of the year ordered by date ascending', async () => {
      repo.set_result(2026, [CHRISTMAS, NEW_YEAR, TIRADENTES])

      const result = await use_case.execute(2026)

      expect(result.map(holiday => holiday.date)).toEqual([
        '2026-01-01',
        '2026-04-21',
        '2026-12-25',
      ])
      expect(repo.calls).toEqual([2026])
    })

    it('projects each holiday to date, name and type only (drops fullName)', async () => {
      repo.set_result(2026, [
        { ...CHRISTMAS, fullName: 'Natal de Jesus Cristo' } as Holiday,
      ])

      const result = await use_case.execute(2026)

      expect(result).toStrictEqual([CHRISTMAS])
      expect(Object.keys(result[0]).sort()).toEqual(['date', 'name', 'type'])
    })

    it('returns an empty list when the year has no holidays', async () => {
      repo.set_result(2026, [])

      await expect(use_case.execute(2026)).resolves.toEqual([])
    })

    it.each([1900, 2199])('accepts the boundary year %i', async year => {
      repo.set_result(year, [])

      await expect(use_case.execute(year)).resolves.toEqual([])
      expect(repo.calls).toEqual([year])
    })
  })

  describe('validation (CA02)', () => {
    it.each([
      ['below 1900', 1899],
      ['above 2199', 2200],
      ['not an integer', 2026.5],
      ['NaN', Number.NaN],
    ])('rejects a year %s with HolidayYearInvalidError and looks up nothing', async (_label, year) => {
      await expect(use_case.execute(year)).rejects.toThrow(
        HolidayYearInvalidError
      )
      expect(repo.calls).toHaveLength(0)
    })

    it('uses the message "Ano inválido."', async () => {
      await expect(use_case.execute(1899)).rejects.toThrow('Ano inválido.')
    })

    it('throws HolidayYearInvalidError when the repository does not support the year (null)', async () => {
      const result = use_case.execute(2030)

      await expect(result).rejects.toThrow(HolidayYearInvalidError)
      expect(repo.calls).toEqual([2030])
    })
  })

  describe('upstream failure (CA04)', () => {
    it('propagates HolidayServiceUnavailableError when the repository is unavailable', async () => {
      repo.set_result(2026, [CHRISTMAS])
      repo.set_unavailable()

      await expect(use_case.execute(2026)).rejects.toThrow(
        HolidayServiceUnavailableError
      )
    })
  })
})
