import type { DiningTableInput } from '@hotelmind/contracts'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'
import { StationMapEditor } from './station_map_editor'

function table(overrides: Partial<DiningTableInput> = {}): DiningTableInput {
  return {
    identificacao: 'Varanda',
    lugares: 4,
    formato: 'QUADRADA',
    posicao_x: 0,
    posicao_y: 0,
    rotacao: 0,
    ...overrides,
  }
}

interface HarnessOptions {
  tables?: DiningTableInput[]
  columns?: number
  rows?: number
}

/** Controlled editor; `current()` returns the latest value sent to onChange. */
function renderEditor({
  tables = [table()],
  columns = 8,
  rows = 6,
}: HarnessOptions = {}) {
  let latest = tables
  let changes = 0

  function Harness() {
    const [value, set_value] = useState(tables)
    return (
      <StationMapEditor
        value={value}
        onChange={next => {
          latest = next
          changes += 1
          set_value(next)
        }}
        columns={columns}
        rows={rows}
      />
    )
  }

  render(
    <>
      <Toaster />
      <Harness />
    </>
  )
  return {
    user: userEvent.setup(),
    current: () => latest,
    change_count: () => changes,
  }
}

function map_table(name: RegExp) {
  return screen.getByRole('button', { name })
}

function position(tables: DiningTableInput[], identificacao: string) {
  const found = tables.find(t => t.identificacao === identificacao)
  return found && { x: found.posicao_x, y: found.posicao_y }
}

describe('StationMapEditor (RF10, CA14, CA15, RNF04)', () => {
  describe('tables on the 2D map', () => {
    it('renders each table as a focusable button labelled with identification and seats', () => {
      renderEditor({
        tables: [
          table(),
          table({ identificacao: 'Janela', lugares: 2, posicao_x: 4 }),
        ],
      })

      const varanda = map_table(/varanda/i)
      expect(varanda).toHaveAccessibleName(/4 lugares/i)
      expect(map_table(/janela/i)).toHaveAccessibleName(/2 lugares/i)
      varanda.focus()
      expect(varanda).toHaveFocus()
    })

    it('selects a table on click, marking it as pressed', async () => {
      const { user } = renderEditor({
        tables: [table(), table({ identificacao: 'Janela', posicao_x: 4 })],
      })

      await user.click(map_table(/varanda/i))

      expect(map_table(/varanda/i)).toHaveAttribute('aria-pressed', 'true')
      expect(map_table(/janela/i)).toHaveAttribute('aria-pressed', 'false')
    })

    it('selects a table with the keyboard', async () => {
      const { user } = renderEditor()

      map_table(/varanda/i).focus()
      await user.keyboard('{Enter}')

      expect(map_table(/varanda/i)).toHaveAttribute('aria-pressed', 'true')
    })
  })

  describe('moving with the arrow keys', () => {
    it.each([
      ['{ArrowRight}', { x: 3, y: 2 }],
      ['{ArrowLeft}', { x: 1, y: 2 }],
      ['{ArrowDown}', { x: 2, y: 3 }],
      ['{ArrowUp}', { x: 2, y: 1 }],
    ])('%s moves the selected table one cell', async (key, expected) => {
      const { user, current } = renderEditor({
        tables: [table({ posicao_x: 2, posicao_y: 2 })],
      })

      await user.click(map_table(/varanda/i))
      await user.keyboard(key)

      expect(position(current(), 'Varanda')).toEqual(expected)
    })

    it('ignores a move out of the map', async () => {
      const { user, current } = renderEditor()

      await user.click(map_table(/varanda/i))
      await user.keyboard('{ArrowLeft}{ArrowUp}')

      expect(position(current(), 'Varanda')).toEqual({ x: 0, y: 0 })
    })

    it('ignores a move over another table', async () => {
      const { user, current } = renderEditor({
        tables: [table(), table({ identificacao: 'Janela', posicao_x: 2 })],
      })

      await user.click(map_table(/varanda/i))
      await user.keyboard('{ArrowRight}')

      expect(position(current(), 'Varanda')).toEqual({ x: 0, y: 0 })
      expect(position(current(), 'Janela')).toEqual({ x: 2, y: 0 })
    })
  })

  describe('adding a table', () => {
    it('places the new table on the first free area, row by row', async () => {
      const { user, current } = renderEditor()

      await user.click(screen.getByRole('button', { name: /adicionar mesa/i }))
      const dialog = await screen.findByRole('dialog')
      await user.type(within(dialog).getByLabelText(/identificação/i), 'Nova')
      const seats = within(dialog).getByLabelText(/lugares/i)
      await user.clear(seats)
      await user.type(seats, '2')
      await user.click(
        within(dialog).getByRole('button', { name: /adicionar|salvar/i })
      )

      expect(current()).toHaveLength(2)
      expect(current()[1]).toMatchObject({
        identificacao: 'Nova',
        lugares: 2,
        posicao_x: 2,
        posicao_y: 0,
      })
      expect(
        await screen.findByRole('button', { name: /nova/i })
      ).toBeInTheDocument()
    })

    it('warns instead of opening the dialog when the map has no free area', async () => {
      const full = Array.from({ length: 12 }, (_, i) =>
        table({
          identificacao: `M${i + 1}`,
          posicao_x: (i % 4) * 2,
          posicao_y: Math.floor(i / 4) * 2,
        })
      )
      const { user, change_count } = renderEditor({ tables: full })

      await user.click(screen.getByRole('button', { name: /adicionar mesa/i }))

      expect(await screen.findByText(/livre/i)).toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(change_count()).toBe(0)
    })

    it('rejects an identification already used in the station', async () => {
      const { user, change_count } = renderEditor()

      await user.click(screen.getByRole('button', { name: /adicionar mesa/i }))
      const dialog = await screen.findByRole('dialog')
      await user.type(
        within(dialog).getByLabelText(/identificação/i),
        'VARANDA'
      )
      await user.click(
        within(dialog).getByRole('button', { name: /adicionar|salvar/i })
      )

      expect(change_count()).toBe(0)
    })
  })

  describe('rotating', () => {
    it('turns a rectangular table 4x2 into 2x4 and back', async () => {
      const { user, current } = renderEditor({
        tables: [table({ formato: 'RETANGULAR' })],
      })

      await user.click(map_table(/varanda/i))
      await user.click(screen.getByRole('button', { name: /girar/i }))
      expect(current()[0].rotacao).toBe(90)

      await user.click(screen.getByRole('button', { name: /girar/i }))
      expect(current()[0].rotacao).toBe(0)
    })

    it('keeps the rotation when the rotated table would not fit', async () => {
      const { user, current } = renderEditor({
        tables: [table({ formato: 'RETANGULAR', posicao_y: 4 })],
      })

      await user.click(map_table(/varanda/i))
      await user.click(screen.getByRole('button', { name: /girar/i }))

      expect(current()[0].rotacao ?? 0).toBe(0)
    })
  })

  describe('editing and removing', () => {
    it('edits the selected table properties', async () => {
      const { user, current } = renderEditor()

      await user.click(map_table(/varanda/i))
      await user.click(screen.getByRole('button', { name: /editar mesa/i }))
      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByLabelText(/identificação/i)).toHaveValue(
        'Varanda'
      )
      const seats = within(dialog).getByLabelText(/lugares/i)
      await user.clear(seats)
      await user.type(seats, '6')
      await user.click(
        within(dialog).getByRole('button', { name: /adicionar|salvar/i })
      )

      expect(current()[0]).toMatchObject({
        identificacao: 'Varanda',
        lugares: 6,
        posicao_x: 0,
        posicao_y: 0,
      })
    })

    it('keeps the id of an existing table when moving it', async () => {
      const { user, current } = renderEditor({
        tables: [table({ id: 'table-1' })],
      })

      await user.click(map_table(/varanda/i))
      await user.keyboard('{ArrowRight}')

      expect(current()[0].id).toBe('table-1')
    })

    it('removes the selected table from the map', async () => {
      const { user, current } = renderEditor({
        tables: [table(), table({ identificacao: 'Janela', posicao_x: 4 })],
      })

      await user.click(map_table(/varanda/i))
      await user.click(screen.getByRole('button', { name: /remover/i }))

      expect(current().map(t => t.identificacao)).toEqual(['Janela'])
      expect(
        screen.queryByRole('button', { name: /varanda/i })
      ).not.toBeInTheDocument()
    })
  })

  describe('2D / 3D tabs (CA15)', () => {
    it('shows every table with its identification on the 3D tab', async () => {
      const { user } = renderEditor({
        tables: [table(), table({ identificacao: 'Janela', posicao_x: 4 })],
      })

      await user.click(screen.getByRole('tab', { name: '3D' }))

      const panel = screen.getByRole('tabpanel')
      expect(within(panel).getByText('Varanda')).toBeInTheDocument()
      expect(within(panel).getByText('Janela')).toBeInTheDocument()
    })

    it('goes back to the 2D editor keeping unsaved moves', async () => {
      const { user, current } = renderEditor({
        tables: [table({ posicao_x: 2, posicao_y: 2 })],
      })

      await user.click(map_table(/varanda/i))
      await user.keyboard('{ArrowRight}')
      await user.click(screen.getByRole('tab', { name: '3D' }))
      await user.click(screen.getByRole('tab', { name: '2D' }))

      expect(screen.getByRole('tab', { name: '2D' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      expect(map_table(/varanda/i)).toBeInTheDocument()
      expect(position(current(), 'Varanda')).toEqual({ x: 3, y: 2 })
    })
  })
})
