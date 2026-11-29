import { zodResolver } from '@hookform/resolvers/zod'
import type { Station, StationUpdateInput } from '@hotelmind/contracts'
import { Button, Input, Label } from '@hotelmind/ui'
import type { ReactNode } from 'react'
import { Controller, type FieldError, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import {
  DEFAULT_MAP_COLUMNS,
  DEFAULT_MAP_ROWS,
  MAP_COLUMNS_RANGE,
  MAP_ROWS_RANGE,
  type StationFormData,
  stationFormSchema,
  to_station_form_values,
  to_station_input,
} from '@/schemas/stations/station_schema'
import { StationMapEditor } from './station_map_editor'

const LIST_PATH = '/configuracoes/estacoes'

export interface StationFormProps {
  title: string
  defaultValues?: Station
  onSubmit: (input: StationUpdateInput) => void
  isPending?: boolean
}

interface FieldProps {
  id: string
  label: string
  error?: FieldError
  className?: string
  children: ReactNode
}

function Field({ id, label, error, className, children }: FieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error?.message && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error.message}
        </p>
      )}
    </div>
  )
}

/** Map size shown while typing: invalid values fall back to a valid one. */
function map_size(
  raw: unknown,
  range: { min: number; max: number },
  fallback: number
): number {
  const value = Number(raw)
  if (!Number.isInteger(value)) return fallback
  return Math.min(range.max, Math.max(range.min, value))
}

export function StationForm({
  title,
  defaultValues,
  onSubmit,
  isPending = false,
}: StationFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<StationFormData>({
    resolver: zodResolver(stationFormSchema as never),
    defaultValues: to_station_form_values(defaultValues),
  })

  const [raw_columns, raw_rows] = useWatch({
    control,
    name: ['mapa_colunas', 'mapa_linhas'],
  })
  const columns = map_size(raw_columns, MAP_COLUMNS_RANGE, DEFAULT_MAP_COLUMNS)
  const rows = map_size(raw_rows, MAP_ROWS_RANGE, DEFAULT_MAP_ROWS)

  return (
    <CrudFormLayout
      title={title}
      backTo={LIST_PATH}
      onSubmit={handleSubmit(data => onSubmit(to_station_input(data)))}
      actions={
        <>
          <Button type="button" variant="outline" asChild>
            <Link to={LIST_PATH}>Cancelar</Link>
          </Button>
          <SaveButton isPending={isPending} />
        </>
      }
    >
      <div className="flex flex-col gap-8">
        <section className="grid gap-4 md:grid-cols-4">
          <h2 className="text-base font-semibold md:col-span-4">
            Dados da estação
          </h2>
          <Field
            id="descricao"
            label="Descrição *"
            error={errors.descricao}
            className="md:col-span-2"
          >
            <Input
              id="descricao"
              autoComplete="off"
              aria-invalid={Boolean(errors.descricao)}
              disabled={isPending}
              {...register('descricao')}
            />
          </Field>
          <Field id="mapa_colunas" label="Colunas" error={errors.mapa_colunas}>
            <Input
              id="mapa_colunas"
              type="number"
              inputMode="numeric"
              aria-invalid={Boolean(errors.mapa_colunas)}
              disabled={isPending}
              {...register('mapa_colunas')}
            />
          </Field>
          <Field id="mapa_linhas" label="Linhas" error={errors.mapa_linhas}>
            <Input
              id="mapa_linhas"
              type="number"
              inputMode="numeric"
              aria-invalid={Boolean(errors.mapa_linhas)}
              disabled={isPending}
              {...register('mapa_linhas')}
            />
          </Field>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">Mapa de mesas</h2>
          <Controller
            control={control}
            name="mesas"
            render={({ field }) => (
              <StationMapEditor
                value={field.value}
                onChange={field.onChange}
                columns={columns}
                rows={rows}
              />
            )}
          />
        </section>
      </div>
    </CrudFormLayout>
  )
}
