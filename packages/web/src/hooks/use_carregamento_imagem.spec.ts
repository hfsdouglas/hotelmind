import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCarregamentoImagem } from './use_carregamento_imagem'

class FakeImage {
  static instancias: FakeImage[] = []
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src = ''
  constructor() {
    FakeImage.instancias.push(this)
  }
}

const imagem_original = globalThis.Image

beforeEach(() => {
  FakeImage.instancias = []
  globalThis.Image = FakeImage as unknown as typeof Image
})

afterEach(() => {
  globalThis.Image = imagem_original
  vi.restoreAllMocks()
})

describe('useCarregamentoImagem', () => {
  it.each([null, ''])('is "ausente" without creating an image for %j', src => {
    const { result } = renderHook(() => useCarregamentoImagem(src))

    expect(result.current).toBe('ausente')
    expect(FakeImage.instancias).toHaveLength(0)
  })

  it('starts "carregando" and assigns the src to a new image', () => {
    const { result } = renderHook(() => useCarregamentoImagem('/logo.png'))

    expect(result.current).toBe('carregando')
    expect(FakeImage.instancias).toHaveLength(1)
    expect(FakeImage.instancias[0].src).toBe('/logo.png')
  })

  it('becomes "carregada" on load', () => {
    const { result } = renderHook(() => useCarregamentoImagem('/logo.png'))

    act(() => FakeImage.instancias[0].onload?.())

    expect(result.current).toBe('carregada')
  })

  it('becomes "falhou" on error', () => {
    const { result } = renderHook(() => useCarregamentoImagem('/logo.png'))

    act(() => FakeImage.instancias[0].onerror?.())

    expect(result.current).toBe('falhou')
  })

  it('restarts as "carregando" when the src changes', () => {
    const { result, rerender } = renderHook(
      ({ src }) => useCarregamentoImagem(src),
      { initialProps: { src: '/a.png' } }
    )
    act(() => FakeImage.instancias[0].onload?.())
    expect(result.current).toBe('carregada')

    rerender({ src: '/b.png' })

    expect(result.current).toBe('carregando')
    expect(FakeImage.instancias.at(-1)?.src).toBe('/b.png')
  })

  it('does not update after unmount', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { unmount } = renderHook(() => useCarregamentoImagem('/logo.png'))
    const imagem = FakeImage.instancias[0]

    unmount()
    imagem.onload?.()

    expect(erro).not.toHaveBeenCalled()
  })
})
