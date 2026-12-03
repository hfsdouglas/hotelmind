import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DashboardDateFilter } from './dashboard_date_filter'

function render_filter(value = '2026-11-28') {
  const onChange = vi.fn()
  render(<DashboardDateFilter value={value} onChange={onChange} />)
  return { onChange }
}

describe('DashboardDateFilter', () => {
  it('mostra o campo "Data" com a data no formato dd/mm/aaaa', () => {
    render_filter('2026-11-28')

    expect(screen.getByRole('textbox', { name: 'Data' })).toHaveValue(
      '28/11/2026'
    )
  })

  it('oferece o calendário do DatePicker', () => {
    render_filter()

    expect(
      screen.getByRole('button', { name: 'Abrir calendário' })
    ).toBeInTheDocument()
  })

  it('chama onChange com a data ISO ao digitar uma data completa', async () => {
    const user = userEvent.setup()
    const { onChange } = render_filter()
    const field = screen.getByRole('textbox', { name: 'Data' })

    await user.clear(field)
    await user.type(field, '29112026')

    expect(onChange).toHaveBeenLastCalledWith('2026-11-29')
  })

  it('chama onChange com a data ISO ao escolher um dia no calendário', async () => {
    const user = userEvent.setup()
    const { onChange } = render_filter('2026-11-28')

    await user.click(screen.getByRole('button', { name: 'Abrir calendário' }))
    await user.click(
      await screen.findByRole('button', { name: /30 de novembro de 2026/ })
    )

    expect(onChange).toHaveBeenLastCalledWith('2026-11-30')
  })

  it('não usa a palavra "período"', () => {
    const { container } = render(
      <DashboardDateFilter value="2026-11-28" onChange={vi.fn()} />
    )

    expect(container).not.toHaveTextContent(/período/i)
  })
})
