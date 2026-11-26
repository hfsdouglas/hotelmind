import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DailyRatesGrid } from './daily_rates_grid'

const rows = [
  {
    data: '2026-12-01',
    tarifario_nome: 'Tarifa Fim de Ano',
    gross_value: 200,
    discount_percentage: 0,
    net_value: 200,
  },
  {
    data: '2026-12-02',
    tarifario_nome: 'Tarifa Fim de Ano',
    gross_value: 200,
    discount_percentage: 10,
    net_value: 180,
  },
  {
    data: '2026-12-31',
    tarifario_nome: 'Tarifa Réveillon',
    gross_value: 500,
    discount_percentage: 0,
    net_value: 500,
  },
]

describe('DailyRatesGrid', () => {
  it('renders the table with the six expected columns', () => {
    render(<DailyRatesGrid rows={rows} onChangeDiscount={() => {}} />)

    for (const nome of [
      'Tarifário',
      'Início (diária)',
      'Término (diária)',
      'Vl. bruto (R$)',
      'Desc. (%)',
      'Vl. líquido (R$)',
    ]) {
      expect(
        screen.getByRole('columnheader', { name: nome })
      ).toBeInTheDocument()
    }
  })

  it('renders one row per night with tariff, start, end (next day), gross and net', () => {
    render(<DailyRatesGrid rows={rows} onChangeDiscount={() => {}} />)

    const body_rows = screen.getAllByRole('row').slice(1)
    expect(body_rows).toHaveLength(3)

    const second_row = within(body_rows[1])
    expect(second_row.getByText('Tarifa Fim de Ano')).toBeInTheDocument()
    expect(second_row.getByText('02/12/2026')).toBeInTheDocument()
    expect(second_row.getByText('03/12/2026')).toBeInTheDocument()
    expect(second_row.getByText('R$ 200,00')).toBeInTheDocument()
    expect(second_row.getByText('R$ 180,00')).toBeInTheDocument()
  })

  it('ends the last night of a month on the first day of the next month', () => {
    render(<DailyRatesGrid rows={rows} onChangeDiscount={() => {}} />)

    const last_row = within(screen.getAllByRole('row')[3])
    expect(last_row.getByText('31/12/2026')).toBeInTheDocument()
    expect(last_row.getByText('01/01/2027')).toBeInTheDocument()
  })

  it('shows the discount of each row in an editable field', () => {
    render(<DailyRatesGrid rows={rows} onChangeDiscount={() => {}} />)

    const inputs = screen.getAllByLabelText(/^Desc\. \(%\)/)
    expect(inputs).toHaveLength(3)
    expect(inputs[0]).toHaveDisplayValue('0')
    expect(inputs[1]).toHaveDisplayValue('10')
  })

  it('calls onChangeDiscount with the row index and the typed percentage', async () => {
    const onChangeDiscount = vi.fn()
    const user = userEvent.setup()
    render(<DailyRatesGrid rows={rows} onChangeDiscount={onChangeDiscount} />)

    const field = screen.getAllByLabelText(/^Desc\. \(%\)/)[0]
    await user.clear(field)
    await user.type(field, '15')

    expect(onChangeDiscount).toHaveBeenLastCalledWith(0, 15)
  })

  it('shows a validation message for a percentage outside 0-100', () => {
    render(
      <DailyRatesGrid
        rows={[{ ...rows[0], discount_percentage: 150 }]}
        onChangeDiscount={() => {}}
      />
    )

    expect(screen.getByText(/entre 0 e 100/i)).toBeInTheDocument()
  })

  it('shows an empty state and no discount inputs when there are no nights', () => {
    render(<DailyRatesGrid rows={[]} onChangeDiscount={() => {}} />)

    expect(screen.getByText(/nenhuma diária/i)).toBeInTheDocument()
    expect(screen.queryAllByLabelText(/^Desc\. \(%\)/)).toHaveLength(0)
  })

  it('disables the discount inputs when disabled', () => {
    render(<DailyRatesGrid rows={rows} onChangeDiscount={() => {}} disabled />)

    for (const field of screen.getAllByLabelText(/^Desc\. \(%\)/)) {
      expect(field).toBeDisabled()
    }
  })
})
