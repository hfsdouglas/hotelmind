import type { HotelTemaPublico } from '@hotelmind/contracts'
import { describe, expect, it } from 'vitest'
import {
  cor_hex_valida,
  cor_texto_sobre,
  resolver_estilo_tema_publico,
} from './tema_publico'

const TEMA: HotelTemaPublico = {
  logo_principal: null,
  cor_primaria: '#7c3aed',
  cor_secundaria: '#64748b',
  cor_fundo: '#fff7ed',
  cor_superficie: '#ffffff',
  cor_texto_principal: '#0f172a',
  cor_texto_secundario: '#475569',
  cor_destaque: '#f59e0b',
}

function estilo(tema: HotelTemaPublico | null): Record<string, unknown> {
  return { ...resolver_estilo_tema_publico(tema) }
}

describe('resolver_estilo_tema_publico', () => {
  it('returns an empty style when there is no theme', () => {
    expect(resolver_estilo_tema_publico(null)).toEqual({})
  })

  it('maps the primary color to primary, ring and primary-text', () => {
    const style = estilo(TEMA)

    expect(style['--primary']).toBe('#7c3aed')
    expect(style['--ring']).toBe('#7c3aed')
    expect(style['--primary-text']).toBe('#7c3aed')
  })

  it('maps background, surface, texts, border and accent', () => {
    const style = estilo(TEMA)

    expect(style['--background']).toBe('#fff7ed')
    expect(style['--orcamento-fundo']).toBe('#fff7ed')
    expect(style['--card']).toBe('#ffffff')
    expect(style['--orcamento-superficie']).toBe('#ffffff')
    expect(style['--foreground']).toBe('#0f172a')
    expect(style['--card-foreground']).toBe('#0f172a')
    expect(style['--orcamento-texto']).toBe('#0f172a')
    expect(style['--muted-foreground']).toBe('#475569')
    expect(style['--border']).toBe('#64748b')
    expect(style['--orcamento-destaque']).toBe('#f59e0b')
  })

  it('derives a readable primary-foreground', () => {
    expect(estilo(TEMA)['--primary-foreground']).toBe('#ffffff')
    expect(
      estilo({ ...TEMA, cor_primaria: '#fde047' })['--primary-foreground']
    ).toBe('#0f172a')
  })

  it('omits only the variables of an invalid color', () => {
    const style = estilo({ ...TEMA, cor_primaria: 'azul' })

    expect(style).not.toHaveProperty('--primary')
    expect(style).not.toHaveProperty('--ring')
    expect(style).not.toHaveProperty('--primary-text')
    expect(style).not.toHaveProperty('--primary-foreground')
    expect(style['--orcamento-fundo']).toBe('#fff7ed')
    expect(style['--orcamento-destaque']).toBe('#f59e0b')
  })
})

describe('cor_texto_sobre', () => {
  it('returns white over a dark color', () => {
    expect(cor_texto_sobre('#1e3a8a')).toBe('#ffffff')
  })

  it('returns dark slate over a light color', () => {
    expect(cor_texto_sobre('#fde047')).toBe('#0f172a')
  })

  it('accepts the 3-digit shorthand', () => {
    expect(cor_texto_sobre('#fff')).toBe('#0f172a')
  })
})

describe('cor_hex_valida', () => {
  it.each(['#abc', '#aabbcc', '#ABC123'])('accepts %s', valor => {
    expect(cor_hex_valida(valor)).toBe(true)
  })

  it.each(['red', '#abcd', '', '#ggg', 'aabbcc'])('rejects "%s"', valor => {
    expect(cor_hex_valida(valor)).toBe(false)
  })
})
