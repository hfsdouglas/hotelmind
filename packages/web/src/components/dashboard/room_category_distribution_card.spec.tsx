import type { DashboardRoomCategoryItem } from '@hotelmind/contracts'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RoomCategoryDistributionCard } from './room_category_distribution_card'

const ITEMS: DashboardRoomCategoryItem[] = [
  { category_id: 'cat-dlx', name: 'Deluxe', quantity: 0 },
  { category_id: 'cat-lux', name: 'Luxo', quantity: 2 },
  { category_id: 'cat-std', name: 'Standard', quantity: 7 },
]

function tile(name: string) {
  return screen.getByText(name).parentElement as HTMLElement
}

describe('RoomCategoryDistributionCard', () => {
  it('mostra o título e a descrição do card', () => {
    render(<RoomCategoryDistributionCard items={ITEMS} />)

    expect(
      screen.getByText('Distribuição por Tipo de Quarto')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Ocupação atual por categoria de acomodação')
    ).toBeInTheDocument()
  })

  it.each([
    ['Deluxe', '0'],
    ['Luxo', '2'],
    ['Standard', '7'],
  ])('mostra o tile %s com %s quartos', (name, quantity) => {
    render(<RoomCategoryDistributionCard items={ITEMS} />)

    expect(tile(name)).toHaveTextContent(`${name}${quantity}quartos`)
  })

  it.each([
    'Deluxe',
    'Luxo',
    'Standard',
  ])('o tile %s usa a superfície inset', name => {
    render(<RoomCategoryDistributionCard items={ITEMS} />)

    expect(tile(name)).toHaveClass(
      'bg-surface-inset',
      'border-surface-inset-border'
    )
    expect(tile(name)).not.toHaveClass('bg-muted/50')
  })

  it('não mostra tiles quando não há categorias', () => {
    render(<RoomCategoryDistributionCard items={[]} />)

    expect(screen.queryByText('quartos')).not.toBeInTheDocument()
  })
})
