import { describe, expect, it } from 'vitest'
import { novaReservaFormSchema } from './reserva.schema'

const base = {
  check_in: '2026-12-01',
  check_out: '2026-12-04',
  quantidade_adultos: 2,
  regime_alimentacao_id: '00000000-0000-4000-8000-0000000000a1',
  quarto_id: '00000000-0000-4000-8000-000000000101',
  titular_nome: 'Maria Souza',
}

describe('novaReservaFormSchema - descontos (spec 042)', () => {
  it('accepts a form without any discount', () => {
    expect(novaReservaFormSchema.safeParse(base).success).toBe(true)
  })

  it.each([
    ['percentual', { type: 'percentual', value: 10 }],
    ['percentual 100', { type: 'percentual', value: 100 }],
    ['valor', { type: 'valor', value: 60.5 }],
  ])('accepts a valid general_discount (%s)', (_label, general_discount) => {
    const result = novaReservaFormSchema.safeParse({
      ...base,
      general_discount,
    })

    expect(result.success).toBe(true)
  })

  it.each([
    ['unknown tipo', { type: 'cupom', value: 10 }],
    ['negative valor', { type: 'valor', value: -1 }],
    ['percentual above 100', { type: 'percentual', value: 100.01 }],
    ['percentual with 3 decimals', { type: 'percentual', value: 10.123 }],
  ])('rejects an invalid general_discount (%s)', (_label, general_discount) => {
    expect(
      novaReservaFormSchema.safeParse({ ...base, general_discount }).success
    ).toBe(false)
  })

  it('accepts daily_discounts with 0..100 and up to 2 decimals', () => {
    const result = novaReservaFormSchema.safeParse({
      ...base,
      daily_discounts: [
        { data: '2026-12-01', discount_percentage: 0 },
        { data: '2026-12-02', discount_percentage: 12.5 },
        { data: '2026-12-03', discount_percentage: 100 },
      ],
    })

    expect(result.success).toBe(true)
  })

  it.each([
    ['above 100', 101],
    ['negative', -0.01],
    ['3 decimals', 10.123],
  ])('rejects a per-night percentage %s', (_label, discount_percentage) => {
    expect(
      novaReservaFormSchema.safeParse({
        ...base,
        daily_discounts: [{ data: '2026-12-01', discount_percentage }],
      }).success
    ).toBe(false)
  })

  it('rejects a per-night discount without a valid ISO date', () => {
    expect(
      novaReservaFormSchema.safeParse({
        ...base,
        daily_discounts: [{ data: '01/12/2026', discount_percentage: 10 }],
      }).success
    ).toBe(false)
  })

  it('keeps the coupon limited to 50 characters', () => {
    expect(
      novaReservaFormSchema.safeParse({
        ...base,
        cupom_desconto: 'X'.repeat(51),
      }).success
    ).toBe(false)
    expect(
      novaReservaFormSchema.safeParse({
        ...base,
        cupom_desconto: 'X'.repeat(50),
      }).success
    ).toBe(true)
  })

  it('accepts an authorization token', () => {
    const result = novaReservaFormSchema.safeParse({
      ...base,
      discount_authorization_token: 'token-abc',
    })

    expect(result.success).toBe(true)
    expect(result.data?.discount_authorization_token).toBe('token-abc')
  })
})

describe('novaReservaFormSchema - hospede_id (RF04, RF11)', () => {
  it('keeps the linked hospede_id in the parsed data', () => {
    const result = novaReservaFormSchema.safeParse({
      ...base,
      hospede_id: 'guest-1',
    })

    expect(result.success).toBe(true)
    expect(result.data?.hospede_id).toBe('guest-1')
  })

  it('accepts hospede_id null (unlinked)', () => {
    const result = novaReservaFormSchema.safeParse({
      ...base,
      hospede_id: null,
    })

    expect(result.success).toBe(true)
    expect(result.data?.hospede_id ?? null).toBeNull()
  })

  it('accepts a form without hospede_id', () => {
    expect(novaReservaFormSchema.safeParse(base).success).toBe(true)
  })
})
