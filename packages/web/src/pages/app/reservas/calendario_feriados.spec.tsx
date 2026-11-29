import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { toast } from 'sonner'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  holidays_requests,
  holidays_unavailable_handler,
  reset_holidays_requests,
} from '@/mocks/holidays/holidays_handlers'
import { server } from '@/mocks/server'
import { Calendario } from './calendario'

function render_calendario() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/reservas/calendario']}>
        <Calendario />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

/** Column header of the day shown as `dd/MM`. */
async function find_day_header(day_month: string) {
  return screen.findByRole('columnheader', {
    name: new RegExp(day_month.replace('/', '\\/')),
  })
}

function day_header(day_month: string) {
  return screen.getByRole('columnheader', {
    name: new RegExp(day_month.replace('/', '\\/')),
  })
}

/** The `dd/MM` date inside the day header (the tooltip trigger on holidays). */
function header_date(day_month: string) {
  return within(day_header(day_month)).getByText(day_month)
}

async function wait_for_holiday(day_month: string) {
  await find_day_header(day_month)
  await waitFor(() =>
    expect(day_header(day_month)).toHaveAttribute('data-holiday', 'true')
  )
}

function make_user() {
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
}

function open_on(date: Date) {
  vi.setSystemTime(date)
}

// RNF01 / CA11: the calendar must compare local dates even in UTC-3.
beforeAll(() => {
  vi.stubEnv('TZ', 'America/Sao_Paulo')
})

afterAll(() => {
  vi.unstubAllEnvs()
})

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  reset_holidays_requests()
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
  vi.spyOn(toast, 'warning').mockImplementation(() => 'id')
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Calendario - destaque de feriados (HU01)', () => {
  it('requests the holidays of both years when the period crosses the new year (CA07)', async () => {
    open_on(new Date(2026, 11, 30))
    render_calendario()

    await waitFor(() =>
      expect([...holidays_requests].sort()).toEqual([2026, 2027])
    )
  })

  it('highlights the 01/01 header without any visible holiday name (CA07)', async () => {
    open_on(new Date(2026, 11, 30))
    render_calendario()

    await wait_for_holiday('01/01')

    const header = day_header('01/01')
    expect(
      within(header).queryByText('Confraternização Universal')
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('exposes the accessible text "Feriado: <nome>" on the holiday header (RF06)', async () => {
    open_on(new Date(2026, 11, 30))
    render_calendario()

    expect(
      await screen.findByRole('columnheader', {
        name: /Feriado: Confraternização Universal/,
      })
    ).toHaveTextContent('01/01')
  })

  it('highlights 25/12 when it is visible (CA07)', async () => {
    open_on(new Date(2026, 11, 20))
    render_calendario()
    await find_day_header('25/12')

    await waitFor(() =>
      expect(day_header('25/12')).toHaveAttribute('data-holiday', 'true')
    )
    expect(day_header('25/12')).toHaveAccessibleName(/Feriado: Natal/)
    expect(
      within(day_header('25/12')).queryByText('Natal')
    ).not.toBeInTheDocument()
  })

  it('does not mark ordinary days as holiday', async () => {
    open_on(new Date(2026, 11, 30))
    render_calendario()
    await find_day_header('01/01')
    await waitFor(() =>
      expect(day_header('01/01')).toHaveAttribute('data-holiday', 'true')
    )

    expect(day_header('31/12')).not.toHaveAttribute('data-holiday')
    expect(day_header('02/01')).not.toHaveAttribute('data-holiday')
    expect(day_header('02/01')).not.toHaveAccessibleName(/Feriado/)
  })

  it('highlights 21/04, not 20/04, in UTC-3 (CA11)', async () => {
    open_on(new Date(2026, 3, 15))
    render_calendario()
    await find_day_header('21/04')

    await waitFor(() =>
      expect(day_header('21/04')).toHaveAttribute('data-holiday', 'true')
    )
    expect(day_header('21/04')).toHaveAccessibleName(/Feriado: Tiradentes/)
    expect(day_header('20/04')).not.toHaveAttribute('data-holiday')
  })

  it('renders without highlight, toast or error message when the API answers 503 (CA10)', async () => {
    server.use(holidays_unavailable_handler)
    open_on(new Date(2026, 11, 30))
    render_calendario()

    await waitFor(() =>
      expect([...holidays_requests].sort()).toEqual([2026, 2027])
    )

    const header = await find_day_header('01/01')
    expect(header).not.toHaveAttribute('data-holiday')
    expect(
      screen.queryByText('Confraternização Universal')
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(
        'Serviço de consulta de feriados indisponível no momento.'
      )
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.warning).not.toHaveBeenCalled()
  })

  describe('holiday name tooltip on the date (CA12)', () => {
    it('opens a tooltip with the holiday name when hovering the date', async () => {
      const user = make_user()
      open_on(new Date(2026, 11, 30))
      render_calendario()
      await wait_for_holiday('01/01')

      await user.hover(header_date('01/01'))

      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Confraternização Universal'
      )
    })

    it('closes the tooltip when the pointer leaves the date', async () => {
      const user = make_user()
      open_on(new Date(2026, 11, 30))
      render_calendario()
      await wait_for_holiday('01/01')
      await user.hover(header_date('01/01'))
      await screen.findByRole('tooltip')

      await user.unhover(header_date('01/01'))

      await waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
      )
    })

    it('opens the tooltip when the date receives keyboard focus and closes it on blur', async () => {
      open_on(new Date(2026, 11, 30))
      render_calendario()
      await wait_for_holiday('01/01')
      const trigger = header_date('01/01')

      act(() => trigger.focus())

      expect(trigger).toHaveFocus()
      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Confraternização Universal'
      )

      act(() => trigger.blur())

      await waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
      )
    })

    it('has no tooltip and is not focusable on an ordinary date', async () => {
      const user = make_user()
      open_on(new Date(2026, 11, 30))
      render_calendario()
      await wait_for_holiday('01/01')
      const ordinary = header_date('02/01')

      await user.hover(ordinary)
      act(() => {
        vi.advanceTimersByTime(1500)
      })
      act(() => ordinary.focus())

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
      expect(ordinary).not.toHaveFocus()
    })
  })

  it('keeps the holiday marker and accessible name when the holiday is today (CA13)', async () => {
    open_on(new Date(2027, 0, 1))
    render_calendario()

    await wait_for_holiday('01/01')

    expect(day_header('01/01')).toHaveAccessibleName(
      /Feriado: Confraternização Universal/
    )
    expect(
      within(day_header('01/01')).queryByText('Confraternização Universal')
    ).not.toBeInTheDocument()
  })
})
