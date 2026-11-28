import type { DashboardOverview } from '@hotelmind/contracts'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, HttpResponse, http } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { render_with_providers } from '@/tests/utils/render_with_providers'
import { DashboardPage, VisaoGeral } from './index'

const URL = 'http://localhost:3000/dashboard/overview'

function make_overview(date: string): DashboardOverview {
  const next_day = date === '2026-11-29'
  return {
    date,
    check_ins: next_day ? 9 : 3,
    check_outs: next_day ? 4 : 2,
    confirmed_reservations: 5,
    total_guests: 41,
    total_children: 6,
    occupied_rooms: 12,
    available_rooms: 8,
    total_rooms: 20,
    occupancy_rate: 60,
    guests_by_meal_plan: [
      {
        meal_plan_id: 'regime-completa',
        title: 'Pensão Completa',
        quantity: 25,
      },
      { meal_plan_id: 'regime-cafe', title: 'Café da Manhã', quantity: 16 },
    ],
    rooms_by_category: [
      { category_id: 'cat-lux', name: 'Luxo', quantity: 4 },
      { category_id: 'cat-std', name: 'Standard', quantity: 8 },
    ],
  }
}

function serve_overview(requested: string[] = []) {
  server.use(
    http.get(URL, ({ request }) => {
      const date = new globalThis.URL(request.url).searchParams.get('date')
      requested.push(date ?? '')
      return HttpResponse.json(make_overview(date ?? ''))
    })
  )
  return requested
}

function card(title: string) {
  return screen.getByRole('group', { name: title })
}

function tile(name: string) {
  return screen.getByText(name).parentElement as HTMLElement
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 28, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('exporta DashboardPage como alias de VisaoGeral', () => {
    expect(DashboardPage).toBe(VisaoGeral)
  })

  it('mostra o título da página e o campo Data com a data local de hoje', async () => {
    serve_overview()

    render_with_providers(<DashboardPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Visão Geral' })
    ).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Data' })).toHaveValue(
      '28/11/2026'
    )
  })

  it('consulta a API com a data de hoje e mostra os valores em todos os cards (CA14)', async () => {
    const requested = serve_overview()

    render_with_providers(<DashboardPage />)

    expect(
      await screen.findByRole('group', { name: 'Check-ins Hoje' })
    ).toHaveTextContent('3')
    expect(requested).toEqual(['2026-11-28'])
    expect(within(card('Total de Pessoas')).getByText('41')).toBeInTheDocument()
    expect(within(card('Total de Crianças')).getByText('6')).toBeInTheDocument()
    expect(
      within(card('Taxa de Ocupação')).getByText('60%')
    ).toBeInTheDocument()
    expect(
      within(card('Reservas Confirmadas')).getByText('5')
    ).toBeInTheDocument()
    expect(within(card('Check-outs Hoje')).getByText('2')).toBeInTheDocument()
    expect(within(card('Quartos Ocupados')).getByText('12')).toBeInTheDocument()
    expect(
      within(card('Quartos Disponíveis')).getByText('8')
    ).toBeInTheDocument()
  })

  it('mostra os regimes e os tiles de categoria vindos da API (CA14)', async () => {
    serve_overview()

    render_with_providers(<DashboardPage />)

    expect(await screen.findByText('Pensão Completa')).toBeInTheDocument()
    expect(screen.getByText('Café da Manhã')).toBeInTheDocument()
    expect(tile('Luxo')).toHaveTextContent('Luxo4quartos')
    expect(tile('Standard')).toHaveTextContent('Standard8quartos')
  })

  it('refaz a consulta com a nova data ao trocar a data no DatePicker (CA14)', async () => {
    const user = userEvent.setup()
    const requested = serve_overview()
    render_with_providers(<DashboardPage />)
    await screen.findByRole('group', { name: 'Check-ins Hoje' })
    const field = screen.getByRole('textbox', { name: 'Data' })

    await user.clear(field)
    await user.type(field, '29112026')

    await vi.waitFor(() =>
      expect(within(card('Check-ins Hoje')).getByText('9')).toBeInTheDocument()
    )
    expect(within(card('Check-outs Hoje')).getByText('4')).toBeInTheDocument()
    expect(requested).toContain('2026-11-29')
    expect(requested[requested.length - 1]).toBe('2026-11-29')
  })

  it('mostra "Para hoje" e nenhum texto de período (CA15)', async () => {
    serve_overview()

    const { container } = render_with_providers(<DashboardPage />)

    expect(await screen.findByText('Para hoje')).toBeInTheDocument()
    expect(screen.getByText('Entradas realizadas hoje')).toBeInTheDocument()
    expect(screen.getByText('Saídas realizadas hoje')).toBeInTheDocument()
    expect(container).not.toHaveTextContent(/período/i)
  })

  it('mostra o skeleton enquanto carrega (CA16)', async () => {
    server.use(
      http.get(URL, async () => {
        await delay('infinite')
        return HttpResponse.json(make_overview('2026-11-28'))
      })
    )

    render_with_providers(<DashboardPage />)

    const skeleton = await screen.findByRole('status')
    expect(skeleton).toHaveAttribute('aria-busy', 'true')
  })

  it('mostra a mensagem de erro quando a API falha (CA16)', async () => {
    server.use(
      http.get(URL, () =>
        HttpResponse.json({ message: 'falha' }, { status: 500 })
      )
    )

    render_with_providers(<DashboardPage />)

    expect(
      await screen.findByText('Não foi possível carregar o dashboard.')
    ).toBeInTheDocument()
  })
})
