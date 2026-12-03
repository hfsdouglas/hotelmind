import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DiningTableDialog } from './dining_table_dialog'

type DialogProps = Parameters<typeof DiningTableDialog>[0]

function renderDialog(props: Partial<DialogProps> = {}) {
  const onSubmit = vi.fn()
  const onClose = vi.fn()
  render(<DiningTableDialog onSubmit={onSubmit} onClose={onClose} {...props} />)
  return { onSubmit, onClose, user: userEvent.setup() }
}

function dialog() {
  return screen.getByRole('dialog')
}

function submit_button() {
  return within(dialog()).getByRole('button', { name: /adicionar|salvar/i })
}

async function choose_shape(
  user: ReturnType<typeof userEvent.setup>,
  name: RegExp
) {
  await user.click(within(dialog()).getByRole('combobox', { name: /formato/i }))
  await user.click(await screen.findByRole('option', { name }))
}

describe('DiningTableDialog (RF08, RF10)', () => {
  it('opens as "Nova mesa" with empty identification', () => {
    renderDialog()

    expect(dialog()).toHaveTextContent(/nova mesa/i)
    expect(within(dialog()).getByLabelText(/identificação/i)).toHaveValue('')
  })

  it('submits the trimmed identification, seats and chosen shape', async () => {
    const { onSubmit, user } = renderDialog()

    await user.type(
      within(dialog()).getByLabelText(/identificação/i),
      '  Varanda 3  '
    )
    const seats = within(dialog()).getByLabelText(/lugares/i)
    await user.clear(seats)
    await user.type(seats, '6')
    await choose_shape(user, /retangular/i)
    await user.click(submit_button())

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      identificacao: 'Varanda 3',
      lugares: 6,
      formato: 'RETANGULAR',
    })
  })

  it('lists the three shapes', async () => {
    const { user } = renderDialog()

    await user.click(
      within(dialog()).getByRole('combobox', { name: /formato/i })
    )

    expect(
      (await screen.findAllByRole('option')).map(o => o.textContent)
    ).toEqual([
      expect.stringMatching(/quadrada/i),
      expect.stringMatching(/redonda/i),
      expect.stringMatching(/retangular/i),
    ])
  })

  it('opens as "Editar mesa" filled with the table data', () => {
    renderDialog({
      table: { identificacao: 'Janela', lugares: 2, formato: 'REDONDA' },
    })

    expect(dialog()).toHaveTextContent(/editar mesa/i)
    expect(within(dialog()).getByLabelText(/identificação/i)).toHaveValue(
      'Janela'
    )
    expect(within(dialog()).getByLabelText(/lugares/i)).toHaveValue(2)
    expect(
      within(dialog()).getByRole('combobox', { name: /formato/i })
    ).toHaveTextContent(/redonda/i)
  })

  it('submits the edited values', async () => {
    const { onSubmit, user } = renderDialog({
      table: { identificacao: 'Janela', lugares: 2, formato: 'REDONDA' },
    })

    const seats = within(dialog()).getByLabelText(/lugares/i)
    await user.clear(seats)
    await user.type(seats, '4')
    await user.click(submit_button())

    expect(onSubmit).toHaveBeenCalledWith({
      identificacao: 'Janela',
      lugares: 4,
      formato: 'REDONDA',
    })
  })

  it('blocks a blank identification', async () => {
    const { onSubmit, user } = renderDialog()

    await user.type(within(dialog()).getByLabelText(/identificação/i), '   ')
    await user.click(submit_button())

    expect(within(dialog()).getByLabelText(/identificação/i)).toHaveAttribute(
      'aria-invalid',
      'true'
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('blocks an identification longer than 20 characters', async () => {
    const { onSubmit, user } = renderDialog()

    await user.type(
      within(dialog()).getByLabelText(/identificação/i),
      'a'.repeat(21)
    )
    await user.click(submit_button())

    expect(within(dialog()).getByLabelText(/identificação/i)).toHaveAttribute(
      'aria-invalid',
      'true'
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it.each(['0', '21'])('blocks %s seats', async value => {
    const { onSubmit, user } = renderDialog()

    await user.type(within(dialog()).getByLabelText(/identificação/i), 'M1')
    const seats = within(dialog()).getByLabelText(/lugares/i)
    await user.clear(seats)
    await user.type(seats, value)
    await user.click(submit_button())

    expect(seats).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('closes on cancel without submitting', async () => {
    const { onSubmit, onClose, user } = renderDialog()

    await user.click(
      within(dialog()).getByRole('button', { name: /cancelar/i })
    )

    expect(onClose).toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
