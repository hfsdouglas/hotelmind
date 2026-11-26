import { describe, expect, it } from 'vitest'
import { DiscountInvalidError } from '@/core/errors/discount_errors'
import { DiscountService } from './discount_service'

const service = new DiscountService()

function nights(values: string[], start = '2027-03-01') {
  const [y, m, d] = start.split('-').map(Number)
  return values.map((gross_value, i) => ({
    data: new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10),
    gross_value,
  }))
}

function net_sum_in_cents(result: { nights: { net_value: string }[] }) {
  return result.nights.reduce(
    (acc, n) => acc + Math.round(Number(n.net_value) * 100),
    0
  )
}

describe('DiscountService.calculate - sem desconto', () => {
  it('keeps net equal to gross with 0% on every night', () => {
    const result = service.calculate({ nights: nights(['200.00', '200.00']) })

    expect(result.nights.map(n => n.discount_percentage)).toEqual([0, 0])
    expect(result.nights.map(n => n.net_value)).toEqual(['200.00', '200.00'])
    expect(result.gross_total).toBe('400.00')
    expect(result.discount_total).toBe('0.00')
    expect(result.valor_total).toBe('400.00')
  })
})

describe('DiscountService.calculate - percentual por diária', () => {
  it('applies the percentage only to the informed night, in cents', () => {
    const nights_list = nights(['200.00', '200.00', '200.00'])
    const result = service.calculate({
      nights: nights_list,
      daily_discounts: [{ data: nights_list[1].data, discount_percentage: 10 }],
    })

    expect(result.nights.map(n => n.net_value)).toEqual([
      '200.00',
      '180.00',
      '200.00',
    ])
    expect(result.nights[1].gross_value).toBe('200.00')
    expect(result.nights[1].discount_percentage).toBe(10)
    expect(result.valor_total).toBe('580.00')
    expect(result.discount_total).toBe('20.00')
  })

  it('rounds the discount of each night to the nearest cent (liquido = bruto - round(bruto * pct))', () => {
    const nights_list = nights(['99.99'])
    const result = service.calculate({
      nights: nights_list,
      daily_discounts: [
        { data: nights_list[0].data, discount_percentage: 12.5 },
      ],
    })

    // 9999 * 12.5% = 1249.875 -> 1250 cents
    expect(result.discount_total).toBe('12.50')
    expect(result.nights[0].net_value).toBe('87.49')
  })

  it('accepts 0% and 100% (net 0.00 is valid)', () => {
    const nights_list = nights(['150.00', '150.00'])
    const result = service.calculate({
      nights: nights_list,
      daily_discounts: [
        { data: nights_list[0].data, discount_percentage: 0 },
        { data: nights_list[1].data, discount_percentage: 100 },
      ],
    })

    expect(result.nights.map(n => n.net_value)).toEqual(['150.00', '0.00'])
    expect(result.valor_total).toBe('150.00')
  })

  it('returns the mean of the per-night percentages rounded to 2 decimals', () => {
    const nights_list = nights(['100.00', '100.00', '100.00'])
    const result = service.calculate({
      nights: nights_list,
      daily_discounts: [
        { data: nights_list[0].data, discount_percentage: 10 },
        { data: nights_list[1].data, discount_percentage: 10 },
        { data: nights_list[2].data, discount_percentage: 15 },
      ],
    })

    expect(result.average_percentage).toBe(11.67)
  })

  it.each([-1, 100.01, 150])('rejects percentage %s outside 0..100', pct => {
    const nights_list = nights(['100.00'])
    expect(() =>
      service.calculate({
        nights: nights_list,
        daily_discounts: [
          { data: nights_list[0].data, discount_percentage: pct },
        ],
      })
    ).toThrow(DiscountInvalidError)
  })

  it('rejects a discount for a date that is not one of the nights', () => {
    expect(() =>
      service.calculate({
        nights: nights(['100.00']),
        daily_discounts: [{ data: '2030-01-01', discount_percentage: 10 }],
      })
    ).toThrow(DiscountInvalidError)
  })
})

describe('DiscountService.calculate - desconto geral percentual', () => {
  it('applies the same percentage to every night', () => {
    const result = service.calculate({
      nights: nights(['200.00', '300.00', '100.00']),
      general_discount: { type: 'percentual', value: 10 },
    })

    expect(result.nights.map(n => n.discount_percentage)).toEqual([10, 10, 10])
    expect(result.nights.map(n => n.net_value)).toEqual([
      '180.00',
      '270.00',
      '90.00',
    ])
    expect(result.valor_total).toBe('540.00')
    expect(result.gross_total).toBe('600.00')
  })
})

describe('DiscountService.calculate - desconto geral em R$', () => {
  it('distributes proportionally to each night gross (R$ 60,00 on R$ 600,00 = 10% each)', () => {
    const result = service.calculate({
      nights: nights(['200.00', '200.00', '200.00']),
      general_discount: { type: 'valor', value: 60 },
    })

    expect(result.nights.map(n => n.discount_percentage)).toEqual([10, 10, 10])
    expect(result.nights.map(n => n.net_value)).toEqual([
      '180.00',
      '180.00',
      '180.00',
    ])
    expect(result.discount_total).toBe('60.00')
  })

  it('puts the rounding remainder on the last night so the discount sums exactly', () => {
    const result = service.calculate({
      nights: nights(['100.00', '100.00', '100.00']),
      general_discount: { type: 'valor', value: 10 },
    })

    // 10,00 / 3 -> 3,33 + 3,33 + 3,34
    expect(result.nights.map(n => n.net_value)).toEqual([
      '96.67',
      '96.67',
      '96.66',
    ])
    expect(result.nights.map(n => n.discount_percentage)).toEqual([
      3.33, 3.33, 3.34,
    ])
    expect(result.discount_total).toBe('10.00')
    expect(result.valor_total).toBe('290.00')
  })

  it('distributes proportionally when the nights have different gross values', () => {
    const result = service.calculate({
      nights: nights(['100.00', '300.00']),
      general_discount: { type: 'valor', value: 40 },
    })

    // 25% of the total: R$ 10 + R$ 30
    expect(result.nights.map(n => n.net_value)).toEqual(['90.00', '270.00'])
    expect(result.nights.map(n => n.discount_percentage)).toEqual([10, 10])
  })

  it('accepts a discount equal to the gross total (net 0.00)', () => {
    const result = service.calculate({
      nights: nights(['100.00', '100.00']),
      general_discount: { type: 'valor', value: 200 },
    })

    expect(result.valor_total).toBe('0.00')
    expect(result.nights.map(n => n.discount_percentage)).toEqual([100, 100])
  })

  it('rejects a discount greater than the gross total (one cent above)', () => {
    expect(() =>
      service.calculate({
        nights: nights(['100.00', '100.00']),
        general_discount: { type: 'valor', value: 200.01 },
      })
    ).toThrow(DiscountInvalidError)
  })
})

describe('DiscountService.calculate - invariantes', () => {
  it.each([
    ['percentual', { type: 'percentual' as const, value: 33.33 }],
    ['valor', { type: 'valor' as const, value: 17.77 }],
  ])('sum of net values equals valor_total to the cent (%s)', (_type, general_discount) => {
    const result = service.calculate({
      nights: nights(['99.99', '123.45', '87.01', '0.07']),
      general_discount,
    })

    expect(net_sum_in_cents(result)).toBe(
      Math.round(Number(result.valor_total) * 100)
    )
    expect(
      Math.round(Number(result.gross_total) * 100) -
        Math.round(Number(result.discount_total) * 100)
    ).toBe(Math.round(Number(result.valor_total) * 100))
  })
})
