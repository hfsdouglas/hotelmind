import { describe, expect, it } from 'vitest'
import { grupoSchema } from './grupo_schema'

describe('grupoSchema - política de desconto', () => {
  it('defaults discount_limit to 0 and unlimited_discount_allowed to false', () => {
    const result = grupoSchema.parse({ grupo: 'Recepção' })

    expect(result.discount_limit).toBe(0)
    expect(result.unlimited_discount_allowed).toBe(false)
  })

  it('keeps the informed limit and permission', () => {
    const result = grupoSchema.parse({
      grupo: 'Vendas',
      discount_limit: 15.5,
      unlimited_discount_allowed: true,
    })

    expect(result.discount_limit).toBe(15.5)
    expect(result.unlimited_discount_allowed).toBe(true)
  })

  it.each([0, 100, 0.01, 99.99])('accepts discount_limit %s', limite => {
    expect(
      grupoSchema.safeParse({ grupo: 'G', discount_limit: limite }).success
    ).toBe(true)
  })

  it.each([
    -0.01, 100.01, 150,
  ])('rejects discount_limit %s (outside 0..100)', limite => {
    expect(
      grupoSchema.safeParse({ grupo: 'G', discount_limit: limite }).success
    ).toBe(false)
  })

  it('rejects discount_limit with more than 2 decimals', () => {
    expect(
      grupoSchema.safeParse({ grupo: 'G', discount_limit: 10.555 }).success
    ).toBe(false)
  })
})
