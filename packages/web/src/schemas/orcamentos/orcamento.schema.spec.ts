import { describe, expect, it } from 'vitest'
import { orcamentoFormSchema } from './orcamento.schema'

const base = {
  check_in: '2026-12-01',
  check_out: '2026-12-04',
  quantidade_adultos: 2,
  regime_alimentacao_id: 'reg-1',
  categoria_quarto_id: 'cat-1',
  lead_nome: 'Mariana Costa',
  lead_telefone: '11999998888',
  lead_email: 'mariana@exemplo.com',
}

describe('orcamentoFormSchema - descontos (spec 042)', () => {
  it('accepts a form without any discount', () => {
    expect(orcamentoFormSchema.safeParse(base).success).toBe(true)
  })

  it.each([
    ['percentual', { type: 'percentual', value: 10 }],
    ['valor', { type: 'valor', value: 60 }],
  ])('accepts a valid general_discount (%s)', (_label, general_discount) => {
    expect(
      orcamentoFormSchema.safeParse({ ...base, general_discount }).success
    ).toBe(true)
  })

  it.each([
    ['unknown tipo', { type: 'cupom', value: 10 }],
    ['negative valor', { type: 'valor', value: -1 }],
    ['percentual above 100', { type: 'percentual', value: 100.01 }],
    ['percentual with 3 decimals', { type: 'percentual', value: 10.123 }],
  ])('rejects an invalid general_discount (%s)', (_label, general_discount) => {
    expect(
      orcamentoFormSchema.safeParse({ ...base, general_discount }).success
    ).toBe(false)
  })

  it.each([
    ['above 100', 101],
    ['negative', -0.01],
    ['3 decimals', 10.123],
  ])('rejects a per-night percentage %s', (_label, discount_percentage) => {
    expect(
      orcamentoFormSchema.safeParse({
        ...base,
        daily_discounts: [{ data: '2026-12-01', discount_percentage }],
      }).success
    ).toBe(false)
  })

  it('accepts valid per-night percentages and an authorization token', () => {
    const result = orcamentoFormSchema.safeParse({
      ...base,
      daily_discounts: [
        { data: '2026-12-01', discount_percentage: 0 },
        { data: '2026-12-02', discount_percentage: 12.5 },
      ],
      discount_authorization_token: 'token-abc',
    })

    expect(result.success).toBe(true)
    expect(result.data?.discount_authorization_token).toBe('token-abc')
  })

  it('keeps the coupon limited to 50 characters', () => {
    expect(
      orcamentoFormSchema.safeParse({ ...base, cupom_desconto: 'X'.repeat(51) })
        .success
    ).toBe(false)
  })
})

describe('orcamentoFormSchema - hospede_id (RF09)', () => {
  it('keeps the linked hospede_id in the parsed data', () => {
    const result = orcamentoFormSchema.safeParse({
      ...base,
      hospede_id: 'guest-1',
    })

    expect(result.success).toBe(true)
    expect(result.data?.hospede_id).toBe('guest-1')
  })

  it('keeps hospede_id null (unlink on edit)', () => {
    const result = orcamentoFormSchema.safeParse({ ...base, hospede_id: null })

    expect(result.success).toBe(true)
    expect(result.data).toHaveProperty('hospede_id', null)
  })

  it('still requires the lead fields with a linked guest (RF10)', () => {
    const result = orcamentoFormSchema.safeParse({
      ...base,
      lead_nome: '',
      hospede_id: 'guest-1',
    })

    expect(result.success).toBe(false)
  })
})
