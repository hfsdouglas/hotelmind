import type { DashboardMealPlanItem } from '@hotelmind/contracts'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MealPlanDistributionCard } from './meal_plan_distribution_card'

const ITEMS: DashboardMealPlanItem[] = [
  { meal_plan_id: 'regime-completa', title: 'Pensão Completa', quantity: 5 },
  { meal_plan_id: 'regime-cafe', title: 'Café da Manhã', quantity: 3 },
]

describe('MealPlanDistributionCard', () => {
  it('mostra o título e a descrição do card', () => {
    render(<MealPlanDistributionCard items={ITEMS} total={8} />)

    expect(
      screen.getByText('Pessoas por Regime de Alimentação')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Distribuição dos hóspedes por tipo de plano alimentar')
    ).toBeInTheDocument()
  })

  it('lista cada regime com a quantidade de pessoas, na ordem recebida', () => {
    render(<MealPlanDistributionCard items={ITEMS} total={8} />)

    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Pensão Completa')).toBeInTheDocument()
    expect(within(items[0]).getByText('5')).toBeInTheDocument()
    expect(within(items[1]).getByText('Café da Manhã')).toBeInTheDocument()
    expect(within(items[1]).getByText('3')).toBeInTheDocument()
  })

  it('renderiza sem erro e sem NaN quando o total de pessoas é 0', () => {
    const { container } = render(
      <MealPlanDistributionCard items={[]} total={0} />
    )

    expect(
      screen.getByText('Pessoas por Regime de Alimentação')
    ).toBeInTheDocument()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
  })
})
