import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FiltroPeriodoCheckIn } from './filtro_periodo_check_in'

function renderizar(
  props: Partial<React.ComponentProps<typeof FiltroPeriodoCheckIn>> = {}
) {
  const onChange = vi.fn()
  render(
    <FiltroPeriodoCheckIn
      check_in_de="2026-11-01"
      check_in_ate="2026-11-30"
      onChange={onChange}
      {...props}
    />
  )
  return { onChange }
}

describe('FiltroPeriodoCheckIn', () => {
  it('renderiza dois campos acessíveis "Check-in de" e "Check-in até"', () => {
    renderizar()

    expect(
      screen.getByRole('textbox', { name: 'Check-in de' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: 'Check-in até' })
    ).toBeInTheDocument()
  })

  it('exibe as datas no formato dd/mm/aaaa', () => {
    renderizar()

    expect(screen.getByRole('textbox', { name: 'Check-in de' })).toHaveValue(
      '01/11/2026'
    )
    expect(screen.getByRole('textbox', { name: 'Check-in até' })).toHaveValue(
      '30/11/2026'
    )
  })

  it('exibe campos vazios quando os limites são undefined', () => {
    renderizar({ check_in_de: undefined, check_in_ate: undefined })

    expect(screen.getByRole('textbox', { name: 'Check-in de' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Check-in até' })).toHaveValue(
      ''
    )
  })

  it('chama onChange com a data ISO ao digitar uma data completa', async () => {
    const user = userEvent.setup()
    const { onChange } = renderizar({
      check_in_de: undefined,
      check_in_ate: undefined,
    })

    await user.type(
      screen.getByRole('textbox', { name: 'Check-in de' }),
      '05122026'
    )

    expect(onChange).toHaveBeenLastCalledWith('check_in_de', '2026-12-05')
  })

  it('chama onChange com string vazia ao apagar um campo', async () => {
    const user = userEvent.setup()
    const { onChange } = renderizar()

    await user.clear(screen.getByRole('textbox', { name: 'Check-in até' }))

    expect(onChange).toHaveBeenLastCalledWith('check_in_ate', '')
  })

  it('não chama onChange com data incompleta', async () => {
    const user = userEvent.setup()
    const { onChange } = renderizar({
      check_in_de: undefined,
      check_in_ate: undefined,
    })

    await user.type(screen.getByRole('textbox', { name: 'Check-in de' }), '121')

    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows small visible labels above both date fields', () => {
    render(<FiltroPeriodoCheckIn onChange={vi.fn()} />)

    for (const texto of ['Check-in de', 'Check-in até']) {
      const label = screen
        .getAllByText(texto)
        .find(el => el.tagName === 'LABEL')
      expect(label).toBeDefined()
      expect(label).not.toHaveClass('sr-only')
      expect(label).toHaveClass('text-xs')
    }
  })
})
