import type { FnrhTemaPublico } from '@hotelmind/contracts'
import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useTemaPublico } from './use_tema_publico'

const TEMA_A: FnrhTemaPublico = {
  logo_principal: null,
  cor_primaria: '#7c3aed',
  cor_secundaria: '#64748b',
  cor_fundo: '#fdf4ff',
  cor_superficie: '#faf5ff',
  cor_texto_principal: '#1e1b4b',
  cor_texto_secundario: '#475569',
  cor_destaque: '#f59e0b',
}

function valor(nome: string) {
  return document.documentElement.style.getPropertyValue(nome)
}

describe('useTemaPublico', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('style')
    document.documentElement.classList.remove('dark')
    localStorage.clear()
  })

  it('aplica as variáveis do tema no elemento html', () => {
    renderHook(() => useTemaPublico(TEMA_A))

    expect(valor('--primary')).toBe('#7c3aed')
    expect(valor('--background')).toBe('#fdf4ff')
  })

  it('mantém o tema do hotel no modo escuro sem tocar na classe dark nem no localStorage', () => {
    document.documentElement.classList.add('dark')
    localStorage.setItem('roomio-theme', 'dark')

    renderHook(() => useTemaPublico(TEMA_A))

    expect(valor('--primary')).toBe('#7c3aed')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('roomio-theme')).toBe('dark')
  })

  it('remove as variáveis ao desmontar', () => {
    const { unmount } = renderHook(() => useTemaPublico(TEMA_A))

    unmount()

    expect(valor('--primary')).toBe('')
    expect(valor('--background')).toBe('')
    expect(valor('--accent-foreground')).toBe('')
  })

  it('remove as variáveis quando o tema passa a null', () => {
    const { rerender } = renderHook(
      ({ tema }: { tema: FnrhTemaPublico | null }) => useTemaPublico(tema),
      { initialProps: { tema: TEMA_A as FnrhTemaPublico | null } }
    )
    expect(valor('--primary')).toBe('#7c3aed')

    rerender({ tema: null })

    expect(valor('--primary')).toBe('')
  })

  it('não define nada quando o tema é null', () => {
    renderHook(() => useTemaPublico(null))

    expect(valor('--primary')).toBe('')
    expect(document.documentElement.getAttribute('style') ?? '').toBe('')
  })

  it('não remove variáveis alheias ao desmontar', () => {
    document.documentElement.style.setProperty('--outra', '1px')
    const { unmount } = renderHook(() => useTemaPublico(TEMA_A))

    unmount()

    expect(valor('--outra')).toBe('1px')
  })
})
