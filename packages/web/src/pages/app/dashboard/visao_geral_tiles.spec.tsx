import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VisaoGeral } from './visao_geral'

// Day 15 -> baseValue 5 -> Standard 14, Deluxe 9, Suite 6, Premium 3.
describe('VisaoGeral characterization (dates and tiles)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 5, 15, 12))
  })
  afterEach(() => vi.useRealTimers())

  it('shows the selected date on the Data button', () => {
    render(<VisaoGeral />)
    expect(
      screen.getByText(new Date(2026, 5, 15).toLocaleDateString())
    ).toBeInTheDocument()
    expect(screen.getByText('Data')).toBeInTheDocument()
  })

  it.each([
    ['Standard', '14'],
    ['Deluxe', '9'],
    ['Suite', '6'],
    ['Premium', '3'],
  ])('shows the %s tile with %s rooms', (tipo, qtd) => {
    render(<VisaoGeral />)
    const tile = screen.getByText(tipo).parentElement as HTMLElement
    expect(tile).toHaveTextContent(`${tipo}${qtd}quartos`)
  })
})
