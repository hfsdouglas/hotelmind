import type { DiningTable } from '@hotelmind/contracts'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StationMap3DView } from './station_map_3d_view'

const tables: DiningTable[] = [
  {
    id: 'table-1',
    identificacao: 'Varanda',
    lugares: 4,
    formato: 'QUADRADA',
    posicao_x: 0,
    posicao_y: 0,
    rotacao: 0,
  },
  {
    id: 'table-2',
    identificacao: 'Janela',
    lugares: 8,
    formato: 'RETANGULAR',
    posicao_x: 4,
    posicao_y: 2,
    rotacao: 90,
  },
]

function renderView(
  props: Partial<Parameters<typeof StationMap3DView>[0]> = {}
) {
  render(<StationMap3DView columns={20} rows={12} tables={tables} {...props} />)
  return userEvent.setup()
}

describe('StationMap3DView (RF11, CA15)', () => {
  it('shows every table with its identification', () => {
    renderView()

    expect(screen.getByText('Varanda')).toBeInTheDocument()
    expect(screen.getByText('Janela')).toBeInTheDocument()
  })

  it('is read-only: no table is interactive without onSelectTable', () => {
    renderView()

    expect(screen.queryAllByRole('button')).toEqual([])
  })

  it('renders an empty map without tables', () => {
    renderView({ tables: [] })

    expect(screen.queryByText('Varanda')).not.toBeInTheDocument()
  })

  it('reports the clicked table id to onSelectTable', async () => {
    const onSelectTable = vi.fn()
    const user = renderView({ onSelectTable })

    await user.click(screen.getByRole('button', { name: /janela/i }))

    expect(onSelectTable).toHaveBeenCalledWith('table-2')
  })

  it('marks the selected table as pressed', () => {
    renderView({ onSelectTable: vi.fn(), selectedId: 'table-1' })

    expect(screen.getByRole('button', { name: /varanda/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(screen.getByRole('button', { name: /janela/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })
})
