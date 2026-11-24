import { describe, expect, it } from 'vitest'
import { tema_hotel_a_fixture } from '@/mocks/fnrh/fnrh_handlers'
import {
  cor_contraste,
  cor_hex_valida,
  resolver_variaveis_tema_publico,
  TEMA_PADRAO_SISTEMA,
} from './tema_publico_fnrh'

describe('cor_hex_valida', () => {
  it.each(['#fff', '#7C3AED', '#7c3aed'])('aceita %s', valor => {
    expect(cor_hex_valida(valor)).toBe(true)
  })

  it.each([
    '',
    '7c3aed',
    '#12345',
    '#gggggg',
    null,
    undefined,
  ])('rejeita %s', valor => {
    expect(cor_hex_valida(valor)).toBe(false)
  })
})

describe('cor_contraste', () => {
  it('retorna branco sobre fundos escuros', () => {
    expect(cor_contraste('#1e1b4b')).toBe('#ffffff')
    expect(cor_contraste('#000000')).toBe('#ffffff')
  })

  it('retorna cor escura sobre fundos claros', () => {
    expect(cor_contraste('#fde047')).toBe('#0f172a')
    expect(cor_contraste('#ffffff')).toBe('#0f172a')
  })
})

describe('resolver_variaveis_tema_publico', () => {
  it('retorna objeto vazio sem tema', () => {
    expect(resolver_variaveis_tema_publico(null)).toEqual({})
  })

  it('mapeia o tema do hotel A nas variáveis do design system', () => {
    const vars = resolver_variaveis_tema_publico(tema_hotel_a_fixture)

    expect(Object.keys(vars).sort()).toEqual(
      [
        '--primary',
        '--primary-foreground',
        '--ring',
        '--primary-text',
        '--secondary',
        '--secondary-foreground',
        '--background',
        '--card',
        '--popover',
        '--muted',
        '--foreground',
        '--card-foreground',
        '--popover-foreground',
        '--muted-foreground',
        '--accent',
        '--accent-foreground',
      ].sort()
    )
    for (const k of ['--primary', '--ring', '--primary-text']) {
      expect(vars[k]).toBe('#7c3aed')
    }
    expect(vars['--background']).toBe('#fdf4ff')
    for (const k of ['--card', '--popover', '--muted']) {
      expect(vars[k]).toBe('#faf5ff')
    }
    for (const k of [
      '--foreground',
      '--card-foreground',
      '--popover-foreground',
    ]) {
      expect(vars[k]).toBe('#1e1b4b')
    }
    expect(vars['--muted-foreground']).toBe('#475569')
    expect(vars['--accent']).toBe('#f59e0b')
    expect(vars['--primary-foreground']).toBe(cor_contraste('#7c3aed'))
    expect(vars['--secondary-foreground']).toBe(cor_contraste('#64748b'))
    expect(vars['--accent-foreground']).toBe(cor_contraste('#f59e0b'))
  })

  it('nunca altera status, destructive nem border', () => {
    const vars = resolver_variaveis_tema_publico(tema_hotel_a_fixture)
    for (const k of [
      '--success',
      '--warning',
      '--info',
      '--destructive',
      '--border',
    ]) {
      expect(vars).not.toHaveProperty(k)
    }
  })

  it('cai individualmente no padrão do sistema para cores inválidas', () => {
    const vars = resolver_variaveis_tema_publico({
      ...tema_hotel_a_fixture,
      cor_primaria: 'azul',
      cor_fundo: '',
    })

    for (const k of ['--primary', '--ring', '--primary-text']) {
      expect(vars[k]).toBe(TEMA_PADRAO_SISTEMA['--primary'])
    }
    expect(vars['--primary-foreground']).toBe(
      cor_contraste(TEMA_PADRAO_SISTEMA['--primary'])
    )
    expect(vars['--background']).toBe(TEMA_PADRAO_SISTEMA['--background'])
    expect(vars['--foreground']).toBe('#1e1b4b')
  })
})
