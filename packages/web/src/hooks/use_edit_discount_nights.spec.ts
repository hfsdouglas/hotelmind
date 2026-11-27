import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useEditDiscountNights } from './use_edit_discount_nights'

const saved_nights = [
  {
    data: '2026-12-01',
    tarifario_id: 't-1',
    tarifario_nome: 'Tarifa Base',
    valor_diaria: '200.00',
    gross_value: '200.00',
    discount_percentage: 0,
    net_value: '200.00',
  },
  {
    data: '2026-12-02',
    tarifario_id: 't-1',
    tarifario_nome: 'Tarifa Base',
    valor_diaria: '180.00',
    gross_value: '200.00',
    discount_percentage: 10,
    net_value: '180.00',
  },
]

const recalculated_nights = [
  { data: '2026-12-01', gross_value: 250, tarifario_nome: 'Tarifa Alta' },
  { data: '2026-12-02', gross_value: 250, tarifario_nome: 'Tarifa Alta' },
  { data: '2026-12-03', gross_value: 250, tarifario_nome: 'Tarifa Alta' },
]

function render_nights(
  overrides: Partial<Parameters<typeof useEditDiscountNights>[0]> = {}
) {
  return renderHook(() =>
    useEditDiscountNights({
      saved_nights,
      discount_type: null,
      discount_value: null,
      pricing_changed: false,
      recalculated_nights,
      ...overrides,
    })
  ).result.current
}

describe('useEditDiscountNights - preço inalterado', () => {
  it('uses the saved nights with gross_value and tarifario_nome', () => {
    const { nights } = render_nights()

    expect(nights).toEqual([
      { data: '2026-12-01', gross_value: 200, tarifario_nome: 'Tarifa Base' },
      { data: '2026-12-02', gross_value: 200, tarifario_nome: 'Tarifa Base' },
    ])
  })

  it('falls back to valor_diaria when the saved night has no gross_value', () => {
    const { nights } = render_nights({
      saved_nights: [
        {
          data: '2026-12-01',
          tarifario_id: 't-1',
          tarifario_nome: 'Tarifa Base',
          valor_diaria: '321.50',
        },
      ],
    })

    expect(nights[0].gross_value).toBe(321.5)
  })

  it('builds the seed from the saved per-night percentages and net values', () => {
    const { initial } = render_nights()

    expect(initial).toEqual({
      nights: [
        { data: '2026-12-01', discount_percentage: 0, net_value: 200 },
        { data: '2026-12-02', discount_percentage: 10, net_value: 180 },
      ],
      general: null,
    })
  })

  it('sets general to null when discount_type is null', () => {
    expect(render_nights({ discount_value: 100 }).initial?.general).toBeNull()
  })

  it('seeds the general discount from discount_type and discount_value', () => {
    const { initial } = render_nights({
      discount_type: 'valor',
      discount_value: 100,
    })

    expect(initial?.general).toEqual({ type: 'valor', value: 100 })
  })

  it('treats a saved night without discount_percentage / net_value as no discount', () => {
    const { initial } = render_nights({
      saved_nights: [
        {
          data: '2026-12-01',
          tarifario_id: 't-1',
          tarifario_nome: 'Tarifa Base',
          valor_diaria: '200.00',
        },
      ],
    })

    expect(initial?.nights).toEqual([
      { data: '2026-12-01', discount_percentage: 0, net_value: 200 },
    ])
  })
})

describe('useEditDiscountNights - preço alterado', () => {
  it('uses the recalculated nights', () => {
    const { nights } = render_nights({ pricing_changed: true })

    expect(nights).toEqual(recalculated_nights)
  })

  it('returns no seed so the discounts start at zero', () => {
    const { initial } = render_nights({
      pricing_changed: true,
      discount_type: 'percentual',
      discount_value: 8,
    })

    expect(initial).toBeUndefined()
  })
})
