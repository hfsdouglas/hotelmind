import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useDailyDiscount } from './use_daily_discount'

const three_nights_of_200 = [
  { data: '2026-12-01', gross_value: 200 },
  { data: '2026-12-02', gross_value: 200 },
  { data: '2026-12-03', gross_value: 200 },
]

function render_hook(nights = three_nights_of_200) {
  return renderHook(({ nights }) => useDailyDiscount(nights), {
    initialProps: { nights },
  })
}

describe('useDailyDiscount - estado inicial', () => {
  it('starts with 0% on every night and net equal to gross', () => {
    const { result } = render_hook()

    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      0, 0, 0,
    ])
    expect(result.current.rows.map(l => l.net_value)).toEqual([200, 200, 200])
    expect(result.current.gross_total).toBe(600)
    expect(result.current.net_total).toBe(600)
    expect(result.current.total_discount).toBe(0)
    expect(result.current.valid).toBe(true)
  })

  it('starts the general discount in % mode with 0', () => {
    const { result } = render_hook()

    expect(result.current.general_discount).toEqual({
      type: 'percentual',
      value: 0,
    })
  })

  it('has no rows and zero totals without nights', () => {
    const { result } = render_hook([])

    expect(result.current.rows).toEqual([])
    expect(result.current.gross_total).toBe(0)
    expect(result.current.net_total).toBe(0)
  })
})

describe('useDailyDiscount - desconto por diária', () => {
  it('recomputes the net of the edited row and the total', () => {
    const { result } = render_hook()

    act(() => result.current.setDailyDiscount(1, 10))

    expect(result.current.rows[1].net_value).toBe(180)
    expect(result.current.rows[0].net_value).toBe(200)
    expect(result.current.net_total).toBe(580)
    expect(result.current.total_discount).toBe(20)
  })

  it('shows the mean of the row percentages in the general field (rounded to 2 decimals)', () => {
    const { result } = render_hook()

    act(() => {
      result.current.setDailyDiscount(0, 10)
      result.current.setDailyDiscount(1, 20)
    })
    expect(result.current.general_discount).toEqual({
      type: 'percentual',
      value: 10,
    })

    act(() => result.current.setDailyDiscount(2, 5))
    expect(result.current.general_discount.value).toBe(11.67)
  })

  it.each([
    ['above 100', 101],
    ['negative', -1],
    ['not a number', Number.NaN],
  ])('flags a row discount %s as invalid', (_label, value) => {
    const { result } = render_hook()

    act(() => result.current.setDailyDiscount(0, value))

    expect(result.current.valid).toBe(false)
  })

  it('accepts 0 and 100 (net 0 is valid)', () => {
    const { result } = render_hook()

    act(() => {
      result.current.setDailyDiscount(0, 0)
      result.current.setDailyDiscount(1, 100)
    })

    expect(result.current.valid).toBe(true)
    expect(result.current.rows[1].net_value).toBe(0)
  })
})

describe('useDailyDiscount - desconto geral em %', () => {
  it('overwrites every row with the general percentage', () => {
    const { result } = render_hook()
    act(() => result.current.setDailyDiscount(0, 50))

    act(() => result.current.setGeneralDiscount(10))

    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      10, 10, 10,
    ])
    expect(result.current.rows.map(l => l.net_value)).toEqual([180, 180, 180])
    expect(result.current.net_total).toBe(540)
  })

  it('flags a general percentage above 100 as invalid', () => {
    const { result } = render_hook()

    act(() => result.current.setGeneralDiscount(100.5))

    expect(result.current.valid).toBe(false)
  })
})

describe('useDailyDiscount - desconto geral em R$', () => {
  it('distributes proportionally to each night gross (R$ 60,00 on R$ 600,00 = 10% each)', () => {
    const { result } = render_hook()
    act(() => result.current.toggleGeneralType('valor'))

    act(() => result.current.setGeneralDiscount(60))

    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      10, 10, 10,
    ])
    expect(result.current.total_discount).toBe(60)
    expect(result.current.net_total).toBe(540)
  })

  it('puts the cent remainder on the last night so the discount sums exactly', () => {
    const { result } = render_hook([
      { data: '2026-12-01', gross_value: 100 },
      { data: '2026-12-02', gross_value: 100 },
      { data: '2026-12-03', gross_value: 100 },
    ])
    act(() => result.current.toggleGeneralType('valor'))

    act(() => result.current.setGeneralDiscount(10))

    expect(result.current.rows.map(l => l.net_value)).toEqual([
      96.67, 96.67, 96.66,
    ])
    expect(result.current.total_discount).toBe(10)
    expect(result.current.net_total).toBe(290)
  })

  it('distributes proportionally across different gross values', () => {
    const { result } = render_hook([
      { data: '2026-12-01', gross_value: 100 },
      { data: '2026-12-02', gross_value: 300 },
    ])
    act(() => result.current.toggleGeneralType('valor'))

    act(() => result.current.setGeneralDiscount(40))

    expect(result.current.rows.map(l => l.net_value)).toEqual([90, 270])
  })

  it('flags an amount greater than the gross total as invalid, with an error message', () => {
    const { result } = render_hook()
    act(() => result.current.toggleGeneralType('valor'))

    act(() => result.current.setGeneralDiscount(600.01))

    expect(result.current.valid).toBe(false)
    expect(result.current.general_error).toEqual(expect.any(String))
  })

  it('accepts an amount equal to the gross total', () => {
    const { result } = render_hook()
    act(() => result.current.toggleGeneralType('valor'))

    act(() => result.current.setGeneralDiscount(600))

    expect(result.current.valid).toBe(true)
    expect(result.current.net_total).toBe(0)
  })
})

describe('useDailyDiscount - alternar R$ / %', () => {
  it('converts the displayed value using the gross total without changing the net', () => {
    const { result } = render_hook()
    act(() => result.current.setGeneralDiscount(10))
    const net_before = result.current.net_total

    act(() => result.current.toggleGeneralType('valor'))

    expect(result.current.general_discount).toEqual({
      type: 'valor',
      value: 60,
    })
    expect(result.current.net_total).toBe(net_before)
  })

  it('converts back from R$ to %', () => {
    const { result } = render_hook()
    act(() => result.current.toggleGeneralType('valor'))
    act(() => result.current.setGeneralDiscount(30))

    act(() => result.current.toggleGeneralType('percentual'))

    expect(result.current.general_discount).toEqual({
      type: 'percentual',
      value: 5,
    })
    expect(result.current.net_total).toBe(570)
  })
})

describe('useDailyDiscount - reinício', () => {
  it('resets row and general discounts when the nights change (dates or suite)', () => {
    const { result, rerender } = render_hook()
    act(() => result.current.setGeneralDiscount(10))
    expect(result.current.net_total).toBe(540)

    rerender({
      nights: [
        { data: '2026-12-10', gross_value: 250 },
        { data: '2026-12-11', gross_value: 250 },
      ],
    })

    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([0, 0])
    expect(result.current.general_discount).toEqual({
      type: 'percentual',
      value: 0,
    })
    expect(result.current.net_total).toBe(500)
  })

  it('resets when the suite changes keeping the same dates but another gross', () => {
    const { result, rerender } = render_hook()
    act(() => result.current.setDailyDiscount(0, 30))

    rerender({
      nights: three_nights_of_200.map(n => ({ ...n, gross_value: 300 })),
    })

    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      0, 0, 0,
    ])
    expect(result.current.gross_total).toBe(900)
  })

  it('keeps the discounts when re-rendered with the same nights', () => {
    const { result, rerender } = render_hook()
    act(() => result.current.setDailyDiscount(0, 30))

    rerender({ nights: three_nights_of_200.map(n => ({ ...n })) })

    expect(result.current.rows[0].discount_percentage).toBe(30)
  })

  it('reiniciar clears the discounts and returns the toggle to %', () => {
    const { result } = render_hook()
    act(() => result.current.toggleGeneralType('valor'))
    act(() => result.current.setGeneralDiscount(60))

    act(() => result.current.reset())

    expect(result.current.general_discount).toEqual({
      type: 'percentual',
      value: 0,
    })
    expect(result.current.net_total).toBe(600)
  })
})

describe('useDailyDiscount - seed de edição (options.initial)', () => {
  const daily_seed = {
    nights: [
      { data: '2026-12-01', discount_percentage: 0, net_value: 200 },
      { data: '2026-12-02', discount_percentage: 10, net_value: 180 },
      { data: '2026-12-03', discount_percentage: 0, net_value: 200 },
    ],
    general: null,
  }

  function render_seeded(
    initial: Parameters<typeof useDailyDiscount>[1] extends infer O
      ? O extends { initial?: infer I }
        ? I
        : never
      : never,
    nights = three_nights_of_200
  ) {
    return renderHook(({ nights }) => useDailyDiscount(nights, { initial }), {
      initialProps: { nights },
    })
  }

  it('seeds the per-night percentages and net values from the saved discounts', () => {
    const { result } = render_seeded(daily_seed)

    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      0, 10, 0,
    ])
    expect(result.current.rows.map(l => l.net_value)).toEqual([200, 180, 200])
    expect(result.current.total_discount).toBe(20)
    expect(result.current.net_total).toBe(580)
    expect(result.current.valid).toBe(true)
  })

  it('seeds a saved percentual general discount in the general field and on every night', () => {
    const { result } = render_seeded({
      nights: daily_seed.nights.map(n => ({
        ...n,
        discount_percentage: 8,
        net_value: 184,
      })),
      general: { type: 'percentual', value: 8 },
    })

    expect(result.current.general_discount).toEqual({
      type: 'percentual',
      value: 8,
    })
    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      8, 8, 8,
    ])
    expect(result.current.net_total).toBe(552)
  })

  it('seeds a saved R$ general discount using cents = gross - net from the server', () => {
    const { result } = render_seeded({
      nights: [
        { data: '2026-12-01', discount_percentage: 16.67, net_value: 166.67 },
        { data: '2026-12-02', discount_percentage: 16.67, net_value: 166.67 },
        { data: '2026-12-03', discount_percentage: 16.66, net_value: 166.66 },
      ],
      general: { type: 'valor', value: 100 },
    })

    expect(result.current.general_discount).toEqual({
      type: 'valor',
      value: 100,
    })
    expect(result.current.rows.map(l => l.net_value)).toEqual([
      166.67, 166.67, 166.66,
    ])
    expect(result.current.total_discount).toBe(100)
    expect(result.current.net_total).toBe(500)
  })

  it('uses the effective percentage of the saved R$ discount (not the max per night)', () => {
    const { result } = render_seeded({
      nights: [
        { data: '2026-12-01', discount_percentage: 16.67, net_value: 166.67 },
        { data: '2026-12-02', discount_percentage: 16.67, net_value: 166.67 },
        { data: '2026-12-03', discount_percentage: 16.66, net_value: 166.66 },
      ],
      general: { type: 'valor', value: 100 },
    })

    expect(result.current.effective_percentage).toBe(16.67)
  })

  it('zeroes the discounts when the nights change to a different key', () => {
    const { result, rerender } = render_seeded(daily_seed)

    rerender({
      nights: [
        { data: '2026-12-01', gross_value: 200 },
        { data: '2026-12-02', gross_value: 200 },
        { data: '2026-12-03', gross_value: 200 },
        { data: '2026-12-04', gross_value: 200 },
      ],
    })

    expect(result.current.rows).toHaveLength(4)
    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      0, 0, 0, 0,
    ])
    expect(result.current.total_discount).toBe(0)
  })

  it('re-applies the seed when the nights return to the saved key', () => {
    const { result, rerender } = render_seeded(daily_seed)

    rerender({ nights: [{ data: '2026-12-01', gross_value: 200 }] })
    expect(result.current.total_discount).toBe(0)
    rerender({ nights: three_nights_of_200 })

    expect(result.current.rows.map(l => l.discount_percentage)).toEqual([
      0, 10, 0,
    ])
  })
})

describe('useDailyDiscount - dirty e payload de edição', () => {
  const seed = {
    nights: [
      { data: '2026-12-01', discount_percentage: 0, net_value: 200 },
      { data: '2026-12-02', discount_percentage: 10, net_value: 180 },
      { data: '2026-12-03', discount_percentage: 0, net_value: 200 },
    ],
    general: null,
  }

  function render_edit(initial = seed) {
    return renderHook(({ nights }) => useDailyDiscount(nights, { initial }), {
      initialProps: { nights: three_nights_of_200 },
    })
  }

  it('starts pristine (dirty false) and sends no discount fields', () => {
    const { result } = render_edit()

    expect(result.current.dirty).toBe(false)
    expect(result.current.buildPayload()).toEqual({})
  })

  it('becomes dirty after editing a night and sends the new daily discounts', () => {
    const { result } = render_edit()

    act(() => result.current.setDailyDiscount(1, 5))

    expect(result.current.dirty).toBe(true)
    expect(result.current.buildPayload()).toEqual({
      daily_discounts: [{ data: '2026-12-02', discount_percentage: 5 }],
    })
  })

  it('becomes dirty after editing the general discount and sends it', () => {
    const { result } = render_edit()

    act(() => result.current.setGeneralDiscount(8))

    expect(result.current.dirty).toBe(true)
    expect(result.current.buildPayload()).toEqual({
      general_discount: { type: 'percentual', value: 8 },
    })
  })

  it('sends daily_discounts [] and general_discount null when the user zeroes everything', () => {
    const { result } = render_edit()

    act(() => result.current.setDailyDiscount(1, 0))

    expect(result.current.dirty).toBe(true)
    expect(result.current.buildPayload()).toEqual({
      daily_discounts: [],
      general_discount: null,
    })
  })

  it('sends [] / null after zeroing a saved general discount', () => {
    const { result } = render_edit({
      nights: seed.nights.map(n => ({
        ...n,
        discount_percentage: 10,
        net_value: 180,
      })),
      general: { type: 'percentual', value: 10 },
    })

    act(() => result.current.setGeneralDiscount(0))

    expect(result.current.buildPayload()).toEqual({
      daily_discounts: [],
      general_discount: null,
    })
  })

  it('without initial, dirty starts false and zeroing keeps the creation payload {}', () => {
    const { result } = render_hook()

    expect(result.current.dirty).toBe(false)
    act(() => result.current.setDailyDiscount(1, 10))
    expect(result.current.dirty).toBe(true)
    act(() => result.current.setDailyDiscount(1, 0))

    expect(result.current.buildPayload()).toEqual({})
  })
})
