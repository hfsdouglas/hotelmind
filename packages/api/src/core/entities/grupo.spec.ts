import { describe, expect, it } from 'vitest'
import { Grupo } from './grupo'

const base = {
  id: '1',
  hotel_id: 'h1',
  grupo: 'Recepcionista',
  descricao: 'Acesso à recepção',
  status: 'S',
  master: 'N',
  created_at: new Date(),
  updated_at: new Date(),
}

describe('Grupo', () => {
  it('creates a grupo', () => {
    const g = Grupo.create(base)
    expect(g.grupo).toBe('Recepcionista')
    expect(g.descricao).toBe('Acesso à recepção')
  })

  it('is_ativo returns true when status is S', () => {
    expect(Grupo.create({ ...base, status: 'S' }).is_ativo).toBe(true)
  })

  it('is_ativo returns false when status is N', () => {
    expect(Grupo.create({ ...base, status: 'N' }).is_ativo).toBe(false)
  })

  it('exposes master', () => {
    expect(Grupo.create({ ...base, master: 'S' }).master).toBe('S')
  })

  it('is_master returns true when master is S', () => {
    expect(Grupo.create({ ...base, master: 'S' }).is_master).toBe(true)
  })

  it('is_master returns false when master is N', () => {
    expect(Grupo.create({ ...base, master: 'N' }).is_master).toBe(false)
  })

  it('descricao can be null', () => {
    const g = Grupo.create({ ...base, descricao: null })
    expect(g.descricao).toBeNull()
  })
})

describe('Grupo - política de desconto (spec 042)', () => {
  it('defaults discount_limit to 0 and unlimited_discount_allowed to false', () => {
    const g = Grupo.create(base)
    expect(g.discount_limit).toBe(0)
    expect(g.unlimited_discount_allowed).toBe(false)
  })

  it('keeps the informed discount_limit and permission', () => {
    const g = Grupo.create({
      ...base,
      discount_limit: 15.5,
      unlimited_discount_allowed: true,
    })
    expect(g.discount_limit).toBe(15.5)
    expect(g.unlimited_discount_allowed).toBe(true)
  })

  it.each([0, 100, 0.01, 99.99])('accepts discount_limit %s', limite => {
    expect(
      Grupo.create({ ...base, discount_limit: limite }).discount_limit
    ).toBe(limite)
  })

  it.each([
    -0.01, 100.01, 150, -5,
  ])('rejects discount_limit %s (out of 0..100)', limite => {
    expect(() => Grupo.create({ ...base, discount_limit: limite })).toThrow()
  })

  it('rejects discount_limit with more than 2 decimals', () => {
    expect(() => Grupo.create({ ...base, discount_limit: 10.555 })).toThrow()
  })
})
