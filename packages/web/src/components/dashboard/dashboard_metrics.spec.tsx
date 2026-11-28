import type { DashboardOverview } from '@hotelmind/contracts'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DashboardMetrics } from './dashboard_metrics'

function make_overview(
  overrides: Partial<DashboardOverview> = {}
): DashboardOverview {
  return {
    date: '2026-11-28',
    check_ins: 3,
    check_outs: 2,
    confirmed_reservations: 5,
    total_guests: 41,
    total_children: 6,
    occupied_rooms: 12,
    available_rooms: 8,
    total_rooms: 20,
    occupancy_rate: 60,
    guests_by_meal_plan: [],
    rooms_by_category: [],
    ...overrides,
  }
}

function card(title: string) {
  return screen.getByRole('group', { name: title })
}

describe('DashboardMetrics', () => {
  it.each([
    ['Total de Pessoas', '41'],
    ['Total de Crianças', '6'],
    ['Taxa de Ocupação', '60%'],
    ['Reservas Confirmadas', '5'],
    ['Check-ins Hoje', '3'],
    ['Check-outs Hoje', '2'],
    ['Quartos Ocupados', '12'],
    ['Quartos Disponíveis', '8'],
  ])('mostra o card "%s" com o valor %s', (title, value) => {
    render(<DashboardMetrics overview={make_overview()} />)

    expect(within(card(title)).getByText(value)).toBeInTheDocument()
  })

  it('descreve as reservas confirmadas como "Para hoje"', () => {
    render(<DashboardMetrics overview={make_overview()} />)

    expect(
      within(card('Reservas Confirmadas')).getByText('Para hoje')
    ).toBeInTheDocument()
  })

  it('descreve check-ins e check-outs como realizados hoje', () => {
    render(<DashboardMetrics overview={make_overview()} />)

    expect(
      within(card('Check-ins Hoje')).getByText('Entradas realizadas hoje')
    ).toBeInTheDocument()
    expect(
      within(card('Check-outs Hoje')).getByText('Saídas realizadas hoje')
    ).toBeInTheDocument()
  })

  it('não mostra textos de período nem de entradas/saídas programadas', () => {
    const { container } = render(
      <DashboardMetrics overview={make_overview()} />
    )

    expect(container).not.toHaveTextContent(/período/i)
    expect(container).not.toHaveTextContent(/programadas/i)
  })

  it('mostra zeros quando não há movimento', () => {
    render(
      <DashboardMetrics
        overview={make_overview({
          check_ins: 0,
          check_outs: 0,
          occupancy_rate: 0,
        })}
      />
    )

    expect(within(card('Check-ins Hoje')).getByText('0')).toBeInTheDocument()
    expect(within(card('Check-outs Hoje')).getByText('0')).toBeInTheDocument()
    expect(within(card('Taxa de Ocupação')).getByText('0%')).toBeInTheDocument()
  })
})
