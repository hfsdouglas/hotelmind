import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VisaoGeral } from './visao_geral'

describe('VisaoGeral visual contract', () => {
  it.each([
    'Standard',
    'Deluxe',
    'Suite',
    'Premium',
  ])('%s tile uses the inset surface', tipo => {
    render(<VisaoGeral />)
    const tile = screen.getByText(tipo).parentElement as HTMLElement
    expect(tile).toHaveClass('bg-surface-inset', 'border-surface-inset-border')
    expect(tile).not.toHaveClass('bg-muted/50')
  })
})
