import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useSearchParams } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFiltroPeriodoCheckIn } from './use_filtro_periodo_check_in'

function render_hook(initial_entry: string) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initial_entry]}>{children}</MemoryRouter>
    )
  }
  return renderHook(
    () => {
      const filtro = useFiltroPeriodoCheckIn()
      const [search_params] = useSearchParams()
      return { filtro, search_params }
    },
    { wrapper: Wrapper }
  )
}

describe('useFiltroPeriodoCheckIn', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 10, 23))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('retorna o mês atual sem escrever na URL quando não há parâmetros', () => {
    const { result } = render_hook('/reservas')

    expect(result.current.filtro.check_in_de).toBe('2026-11-01')
    expect(result.current.filtro.check_in_ate).toBe('2026-11-30')
    expect(result.current.search_params.toString()).toBe('')
  })

  it('lê o período explícito da URL', () => {
    const { result } = render_hook(
      '/reservas?check_in_de=2026-12-01&check_in_ate=2026-12-31'
    )

    expect(result.current.filtro.check_in_de).toBe('2026-12-01')
    expect(result.current.filtro.check_in_ate).toBe('2026-12-31')
  })

  it('retorna undefined nos dois limites quando ambos estão presentes e vazios', () => {
    const { result } = render_hook('/reservas?check_in_de=&check_in_ate=')

    expect(result.current.filtro.check_in_de).toBeUndefined()
    expect(result.current.filtro.check_in_ate).toBeUndefined()
  })

  it('volta ao mês atual quando a URL tem data malformada', () => {
    const { result } = render_hook('/reservas?check_in_de=2026-13-45')

    expect(result.current.filtro.check_in_de).toBe('2026-11-01')
    expect(result.current.filtro.check_in_ate).toBe('2026-11-30')
  })

  it('ajusta o outro limite e escreve os dois parâmetros, resetando a página e mantendo busca e status', () => {
    const { result } = render_hook(
      '/reservas?pagina=3&busca=Maria&status=confirmada'
    )

    act(() => {
      result.current.filtro.setPeriodo('check_in_de', '2026-12-01')
    })

    const params = result.current.search_params
    expect(params.get('check_in_de')).toBe('2026-12-01')
    expect(params.get('check_in_ate')).toBe('2026-12-01')
    expect(params.get('pagina')).toBe('1')
    expect(params.get('busca')).toBe('Maria')
    expect(params.get('status')).toBe('confirmada')
    expect(result.current.filtro.check_in_de).toBe('2026-12-01')
    expect(result.current.filtro.check_in_ate).toBe('2026-12-01')
  })

  it('escreve também o limite padrão ao alterar só um campo a partir do mês atual', () => {
    const { result } = render_hook('/reservas')

    act(() => {
      result.current.filtro.setPeriodo('check_in_ate', '2026-11-20')
    })

    expect(result.current.search_params.get('check_in_de')).toBe('2026-11-01')
    expect(result.current.search_params.get('check_in_ate')).toBe('2026-11-20')
    expect(result.current.search_params.get('pagina')).toBe('1')
  })

  it('mantém parceiro e limite ao alterar o período', () => {
    const { result } = render_hook(
      '/reservas?pagina=2&limite=100&parceiro_id=p-1'
    )

    act(() => {
      result.current.filtro.setPeriodo('check_in_de', '2026-11-05')
    })

    expect(result.current.search_params.get('parceiro_id')).toBe('p-1')
    expect(result.current.search_params.get('limite')).toBe('100')
    expect(result.current.search_params.get('pagina')).toBe('1')
  })

  it('persiste o limite apagado como chave presente e vazia', () => {
    const { result } = render_hook('/reservas')

    act(() => {
      result.current.filtro.setPeriodo('check_in_ate', '')
    })

    expect(result.current.search_params.has('check_in_ate')).toBe(true)
    expect(result.current.search_params.get('check_in_ate')).toBe('')
    expect(result.current.search_params.get('check_in_de')).toBe('2026-11-01')
    expect(result.current.filtro.check_in_ate).toBeUndefined()
    expect(result.current.filtro.check_in_de).toBe('2026-11-01')
  })

  it('não preenche um limite aberto ao alterar o outro campo', () => {
    const { result } = render_hook('/reservas?check_in_de=&check_in_ate=')

    act(() => {
      result.current.filtro.setPeriodo('check_in_de', '2026-12-05')
    })

    expect(result.current.search_params.get('check_in_de')).toBe('2026-12-05')
    expect(result.current.search_params.get('check_in_ate')).toBe('')
    expect(result.current.filtro.check_in_ate).toBeUndefined()
  })
})
