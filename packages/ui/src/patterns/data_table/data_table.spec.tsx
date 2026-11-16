import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { type Column, DataTable } from './data_table'

interface Row {
  id: string
  nome: string
}

const columns: Column<Row>[] = [{ key: 'nome', header: 'Nome' }]

describe('DataTable', () => {
  it('keeps the configured column count in its loading row', () => {
    render(<DataTable columns={columns} data={[]} isLoading />)

    expect(screen.getByText('Carregando...')).toBeInTheDocument()
    expect(screen.getByRole('cell')).toHaveAttribute('colspan', '1')
  })

  it('renders the empty state after loading ends', () => {
    render(
      <DataTable columns={columns} data={[]} emptyMessage="Sem quartos." />
    )

    expect(screen.getByText('Sem quartos.')).toBeInTheDocument()
  })

  it('marks rows listed in selectedIds as selected', () => {
    render(
      <DataTable
        columns={columns}
        data={[
          { id: 'a', nome: 'Um' },
          { id: 'b', nome: 'Dois' },
        ]}
        selectedIds={['b']}
      />
    )

    expect(screen.getByText('Dois').closest('tr')).toHaveAttribute(
      'data-state',
      'selected'
    )
    expect(screen.getByText('Um').closest('tr')).not.toHaveAttribute(
      'data-state'
    )
  })

  describe('sortable headers', () => {
    const sortable: Column<Row>[] = [
      { key: 'nome', header: 'Nome', sortable: true },
      { key: 'outro', header: 'Outro' },
      { key: 'acoes', header: '' },
    ]

    it('sorts through a button inside the header', async () => {
      const onSort = vi.fn()
      render(<DataTable columns={sortable} data={[]} onSort={onSort} />)

      await userEvent.click(screen.getByRole('button', { name: 'Nome' }))

      expect(onSort).toHaveBeenCalledWith('nome')
      expect(screen.getAllByRole('button')).toHaveLength(1)
    })

    it('sets aria-sort on sortable headers only', () => {
      render(
        <DataTable
          columns={sortable}
          data={[]}
          ordenar_por="nome"
          direcao="desc"
          onSort={() => {}}
        />
      )

      expect(
        screen.getByRole('columnheader', { name: 'Nome' })
      ).toHaveAttribute('aria-sort', 'descending')
      expect(
        screen.getByRole('columnheader', { name: 'Outro' })
      ).not.toHaveAttribute('aria-sort')
    })

    it('reports ascending and none states', () => {
      const { rerender } = render(
        <DataTable
          columns={sortable}
          data={[]}
          ordenar_por="nome"
          direcao="asc"
          onSort={() => {}}
        />
      )
      expect(
        screen.getByRole('columnheader', { name: 'Nome' })
      ).toHaveAttribute('aria-sort', 'ascending')
      rerender(<DataTable columns={sortable} data={[]} onSort={() => {}} />)
      expect(
        screen.getByRole('columnheader', { name: 'Nome' })
      ).toHaveAttribute('aria-sort', 'none')
    })

    it('renders no sort button or aria-sort without onSort', () => {
      render(<DataTable columns={sortable} data={[]} />)

      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(
        screen.getByRole('columnheader', { name: 'Nome' })
      ).not.toHaveAttribute('aria-sort')
    })

    it('keeps the screen reader label on the action column', () => {
      render(<DataTable columns={sortable} data={[]} onSort={() => {}} />)

      expect(screen.getByText('Ações')).toHaveClass('sr-only')
    })
  })
})
