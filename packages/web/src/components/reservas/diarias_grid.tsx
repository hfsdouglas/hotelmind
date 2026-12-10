import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@hotelmind/ui'
import type { DailyRow } from '@/hooks/use_desconto_diario'
import { useNumericField } from '@/hooks/use_numeric_field'

interface DiariasGridProps {
  rows: DailyRow[]
  onChangeDesconto: (index: number, percentual: number) => void
  disabled?: boolean
}

function format_currency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
    .format(value)
    .replace(/ /g, ' ')
}

function format_date(iso: string) {
  const [year, month, day] = iso.split('-')
  return `${day}/${month}/${year}`
}

function next_day(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  const data = new Date(Date.UTC(year, month - 1, day + 1))
  return data.toISOString().slice(0, 10)
}

function percentual_invalido(value: number) {
  return !Number.isFinite(value) || value < 0 || value > 100
}

function DescontoField({
  row,
  invalid,
  disabled,
  onChange,
}: {
  row: DailyRow
  invalid: boolean
  disabled?: boolean
  onChange: (value: number) => void
}) {
  const field = useNumericField(row.pcdesconto, onChange)
  return (
    <Input
      type="number"
      step="any"
      inputMode="decimal"
      className="h-8"
      aria-label={`Desc. (%) ${format_date(row.data)}`}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      value={field.text}
      onChange={event => field.onChangeText(event.target.value)}
    />
  )
}

export function DiariasGrid({
  rows,
  onChangeDesconto,
  disabled,
}: DiariasGridProps) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-muted-foreground/30 bg-muted/30 p-4 text-sm text-muted-foreground">
        Nenhuma diária para exibir. Selecione o período e a suíte.
      </p>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tarifário</TableHead>
          <TableHead>Início (diária)</TableHead>
          <TableHead>Término (diária)</TableHead>
          <TableHead className="text-right">Vl. bruto (R$)</TableHead>
          <TableHead className="w-32">Desc. (%)</TableHead>
          <TableHead className="text-right">Vl. líquido (R$)</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => {
          const invalid = percentual_invalido(row.pcdesconto)
          return (
            <TableRow key={row.data}>
              <TableCell>{row.tarifario_nome}</TableCell>
              <TableCell>{format_date(row.data)}</TableCell>
              <TableCell>{format_date(next_day(row.data))}</TableCell>
              <TableCell className="text-right">
                {format_currency(row.vlbruto)}
              </TableCell>
              <TableCell>
                <DescontoField
                  row={row}
                  invalid={invalid}
                  disabled={disabled}
                  onChange={value => onChangeDesconto(index, value)}
                />
                {invalid && (
                  <span className="block text-xs text-destructive">
                    O desconto deve estar entre 0 e 100.
                  </span>
                )}
              </TableCell>
              <TableCell className="text-right">
                {format_currency(row.vlliquido)}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
