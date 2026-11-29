import type { PeriodoTarifarioCalendario } from '@hotelmind/contracts'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  TarifarioCalendarDay,
  type TarifarioCalendarDayProps,
} from './tarifario_calendar_day'

const CHRISTMAS = '2026-12-25'

const OCCUPYING_PERIOD: PeriodoTarifarioCalendario = {
  id: 'tar-natal',
  categoria_quarto_id: 'cat-1',
  nome: 'Pacote Natal',
  datas: [CHRISTMAS],
  valor_diaria: '650.00',
  ativo: true,
}

function render_day(overrides: Partial<TarifarioCalendarDayProps> = {}) {
  return render(
    <TarifarioCalendarDay
      isoDate={CHRISTMAS}
      dayNumber={25}
      isCurrentMonth={true}
      isToday={false}
      isSelected={false}
      isConflicting={false}
      occupiedPeriods={[]}
      onToggleDay={vi.fn()}
      {...overrides}
    />
  )
}

function get_cell() {
  return screen.getByTestId(`calendar-day-cell-${CHRISTMAS}`)
}

function get_day_button() {
  return screen.getByTestId(`calendar-day-${CHRISTMAS}`)
}

describe('TarifarioCalendarDay', () => {
  it('calls onToggleDay when day is clicked', async () => {
    const user = userEvent.setup()
    const onToggleDay = vi.fn()

    render(
      <TarifarioCalendarDay
        isoDate="2026-11-15"
        dayNumber={15}
        isCurrentMonth={true}
        isToday={false}
        isSelected={false}
        isConflicting={false}
        occupiedPeriods={[]}
        onToggleDay={onToggleDay}
      />
    )

    const button = screen.getByTestId('calendar-day-2026-11-15')
    await user.click(button)

    expect(onToggleDay).toHaveBeenCalledWith('2026-11-15')
  })

  it('renders selected state indicator', () => {
    render(
      <TarifarioCalendarDay
        isoDate="2026-11-15"
        dayNumber={15}
        isCurrentMonth={true}
        isToday={false}
        isSelected={true}
        isConflicting={false}
        occupiedPeriods={[]}
        onToggleDay={vi.fn()}
      />
    )

    const cell = screen.getByTestId('calendar-day-cell-2026-11-15')
    expect(cell).toHaveAttribute('data-selected', 'true')
  })

  describe('holiday highlight (RF07)', () => {
    it('marks the cell as holiday when holidayName is given', () => {
      render_day({ holidayName: 'Natal' })

      expect(get_cell()).toHaveAttribute('data-holiday', 'true')
    })

    it('shows the holiday name inside the cell', () => {
      render_day({ holidayName: 'Natal' })

      expect(within(get_cell()).getByText('Natal')).toBeVisible()
    })

    it('adds "Feriado: <nome>" to the day aria-label', () => {
      render_day({ holidayName: 'Natal' })

      expect(get_day_button()).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Feriado: Natal')
      )
    })

    it('has no holiday marker, name or label without holidayName', () => {
      render_day()

      expect(get_cell()).not.toHaveAttribute('data-holiday')
      expect(get_day_button()).toHaveAttribute(
        'aria-label',
        expect.not.stringContaining('Feriado')
      )
      expect(within(get_cell()).queryByText('Natal')).not.toBeInTheDocument()
    })

    it('keeps the toggle working on a holiday', async () => {
      const user = userEvent.setup()
      const onToggleDay = vi.fn()
      render_day({ holidayName: 'Natal', onToggleDay })

      await user.click(get_day_button())

      expect(onToggleDay).toHaveBeenCalledWith(CHRISTMAS)
    })
  })

  describe('holiday combined with other states (CA09)', () => {
    it('keeps the occupied state and still shows the holiday', () => {
      render_day({ holidayName: 'Natal', occupiedPeriods: [OCCUPYING_PERIOD] })

      const cell = get_cell()
      expect(cell).toHaveAttribute('data-occupied', 'true')
      expect(cell).toHaveAttribute('data-holiday', 'true')
      expect(within(cell).getByText('Pacote Natal')).toBeInTheDocument()
      expect(within(cell).getByText('Natal')).toBeInTheDocument()
      expect(get_day_button()).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Ocupado por Pacote Natal')
      )
      expect(get_day_button()).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Feriado: Natal')
      )
    })

    it('keeps the selected state and still shows the holiday', () => {
      render_day({ holidayName: 'Natal', isSelected: true })

      const cell = get_cell()
      expect(cell).toHaveAttribute('data-selected', 'true')
      expect(cell).toHaveAttribute('data-holiday', 'true')
      expect(within(cell).getByText('Selecionado')).toBeInTheDocument()
      expect(within(cell).getByText('Natal')).toBeInTheDocument()
      expect(get_day_button()).toHaveAttribute('aria-checked', 'true')
      expect(get_day_button()).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Feriado: Natal')
      )
    })

    it('keeps the conflict state and still shows the holiday', () => {
      render_day({
        holidayName: 'Natal',
        isSelected: true,
        isConflicting: true,
        occupiedPeriods: [OCCUPYING_PERIOD],
      })

      const cell = get_cell()
      expect(cell).toHaveAttribute('data-conflict', 'true')
      expect(cell).toHaveAttribute('data-holiday', 'true')
      expect(within(cell).getByText('Conflito')).toBeInTheDocument()
      expect(within(cell).getByText('Natal')).toBeInTheDocument()
      expect(get_day_button()).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Data em conflito')
      )
      expect(get_day_button()).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Feriado: Natal')
      )
    })
  })
})
