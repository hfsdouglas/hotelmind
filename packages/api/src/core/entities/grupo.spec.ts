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
