import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/table/table'
import { cn } from '../../lib/cn'

export interface Column<T> {
  key: string
  header: string
  sortable?: boolean
  render?: (row: T) => React.ReactNode
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  ordenar_por?: string
  direcao?: 'asc' | 'desc'
  onSort?: (campo: string) => void
  isLoading?: boolean
  selectedIds?: string[]
  emptyMessage?: string
  className?: string
}

export function DataTable<T extends { id?: string }>({
  columns,
  data,
  ordenar_por,
  direcao,
  onSort,
  isLoading,
  selectedIds,
  emptyMessage = 'Nenhum resultado encontrado.',
  className,
}: DataTableProps<T>) {
  function SortIcon({ campo }: { campo: string }) {
    if (!onSort) return null
    if (ordenar_por !== campo)
      return <ArrowUpDown className="ml-1 h-3 w-3 opacity-70" />
    return direcao === 'asc' ? (
      <ArrowUp className="ml-1 h-3 w-3" />
    ) : (
      <ArrowDown className="ml-1 h-3 w-3" />
    )
  }

  function aria_sort(col: Column<T>) {
    if (!col.sortable || !onSort) return undefined
    if (ordenar_por !== col.key) return 'none'
    return direcao === 'desc' ? 'descending' : 'ascending'
  }

  return (
    <div
      className={cn(
        'flex flex-1 min-h-0 flex-col rounded-md border bg-card shadow-card dark:shadow-none overflow-hidden',
        className
      )}
    >
      <Table containerClassName="h-full">
        <TableHeader>
          <TableRow>
            {columns.map(col => (
              <TableHead
                key={col.key}
                aria-sort={aria_sort(col)}
                className={col.sortable && onSort ? 'select-none' : ''}
              >
                {col.sortable && onSort ? (
                  <button
                    type="button"
                    className="inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-table-focus-ring"
                    onClick={() => onSort(col.key)}
                  >
                    {col.header}
                    <SortIcon campo={col.key} />
                  </button>
                ) : (
                  <span className="flex items-center">
                    {col.header || <span className="sr-only">Ações</span>}
                  </span>
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="text-center text-muted-foreground py-8"
              >
                Carregando...
              </TableCell>
            </TableRow>
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="text-center text-muted-foreground py-8"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            data.map((row, i) => (
              <TableRow
                key={row.id ?? i}
                data-state={
                  row.id && selectedIds?.includes(row.id)
                    ? 'selected'
                    : undefined
                }
              >
                {columns.map(col => (
                  <TableCell key={col.key}>
                    {col.render
                      ? col.render(row)
                      : String((row as Record<string, unknown>)[col.key] ?? '')}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
