import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { describe, expect, it, vi } from 'vitest'
import { make_station, make_table } from '@/tests/utils/stations_api'
import { StationForm } from './station_form'

function renderForm(props: Partial<Parameters<typeof StationForm>[0]> = {}) {
  const onSubmit = vi.fn()
  render(
    <MemoryRouter>
      <Toaster />
      <StationForm title="Nova Estação" onSubmit={onSubmit} {...props} />
    </MemoryRouter>
  )
  return { onSubmit, user: userEvent.setup() }
}

function save_button() {
  return screen.getByRole('button', { name: /salvar|salvando/i })
}

const existing = make_station({
  id: 'station-1',
  descricao: 'Restaurante',
  mapa_colunas: 24,
  mapa_linhas: 14,
  mesas: [make_table({ id: 'table-1', identificacao: 'Varanda' })],
})

describe('StationForm (CA13)', () => {
  it('starts with the default 20 x 12 map and an empty description', () => {
    renderForm()

    expect(
      screen.getByRole('heading', { name: /nova estação/i })
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/descrição/i)).toHaveValue('')
    expect(screen.getByLabelText(/colunas/i)).toHaveValue(20)
    expect(screen.getByLabelText(/linhas/i)).toHaveValue(12)
    expect(
      screen.getByRole('button', { name: /adicionar mesa/i })
    ).toBeInTheDocument()
  })

  it('submits the trimmed data and the tables together', async () => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/descrição/i), '  Lounge  ')
    await user.click(screen.getByRole('button', { name: /adicionar mesa/i }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/identificação/i), 'M1')
    await user.click(
      within(dialog).getByRole('button', { name: /adicionar|salvar/i })
    )
    await user.click(save_button())

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0][0]).toEqual({
      descricao: 'Lounge',
      mapa_colunas: 20,
      mapa_linhas: 12,
      mesas: [
        expect.objectContaining({
          identificacao: 'M1',
          posicao_x: 0,
          posicao_y: 0,
        }),
      ],
    })
  })

  it('loads an existing station and keeps the table ids on submit', async () => {
    const { onSubmit, user } = renderForm({
      title: 'Editar Estação',
      defaultValues: existing,
    })

    expect(screen.getByLabelText(/descrição/i)).toHaveValue('Restaurante')
    expect(screen.getByLabelText(/colunas/i)).toHaveValue(24)
    expect(screen.getByLabelText(/linhas/i)).toHaveValue(14)

    await user.click(screen.getByRole('button', { name: /varanda/i }))
    await user.keyboard('{ArrowRight}')
    await user.click(save_button())

    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      descricao: 'Restaurante',
      mapa_colunas: 24,
      mapa_linhas: 14,
      mesas: [{ id: 'table-1', identificacao: 'Varanda', posicao_x: 1 }],
    })
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('hotel_id')
  })

  it.each([
    ['a blank description', /descrição/i, '   '],
    ['a description longer than 100', /descrição/i, 'a'.repeat(101)],
  ])('blocks %s', async (_case, label, value) => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(label), value)
    await user.click(save_button())

    expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it.each([
    ['columns below 8', /colunas/i, '7'],
    ['columns above 60', /colunas/i, '61'],
    ['rows below 6', /linhas/i, '5'],
    ['rows above 40', /linhas/i, '41'],
  ])('blocks %s', async (_case, label, value) => {
    const { onSubmit, user } = renderForm()

    await user.type(screen.getByLabelText(/descrição/i), 'Lounge')
    const field = screen.getByLabelText(label)
    await user.clear(field)
    await user.type(field, value)
    await user.click(save_button())

    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('disables saving while pending', () => {
    renderForm({ isPending: true })

    expect(save_button()).toBeDisabled()
  })
})
