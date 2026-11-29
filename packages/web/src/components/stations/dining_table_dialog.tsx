import { zodResolver } from '@hookform/resolvers/zod'
import type { DiningTableShape } from '@hotelmind/contracts'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { type FormEvent, useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import {
  DINING_TABLE_SHAPE_OPTIONS,
  type DiningTableFormData,
  diningTableFormSchema,
} from '@/schemas/stations/station_schema'

export interface DiningTableDialogValues {
  identificacao: string
  lugares: number
  formato: DiningTableShape
}

export interface DiningTableDialogProps {
  /** Table being edited; omitted to create a new one. */
  table?: DiningTableDialogValues
  /** Identifications already used by the other tables of the station. */
  usedIdentifications?: string[]
  onSubmit: (values: DiningTableDialogValues) => void
  onClose: () => void
}

const DEFAULT_VALUES: DiningTableFormData = {
  identificacao: '',
  lugares: 4,
  formato: 'QUADRADA',
}

export function DiningTableDialog({
  table,
  usedIdentifications = [],
  onSubmit,
  onClose,
}: DiningTableDialogProps) {
  const id = useId()
  const is_edit = table !== undefined
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DiningTableFormData>({
    resolver: zodResolver(diningTableFormSchema as never),
    defaultValues: table ?? DEFAULT_VALUES,
  })

  const used = new Set(usedIdentifications.map(v => v.trim().toLowerCase()))

  const submit = handleSubmit(values => {
    if (used.has(values.identificacao.toLowerCase())) {
      setError('identificacao', {
        message: 'Já existe uma mesa com esta identificação.',
      })
      return
    }
    onSubmit({
      identificacao: values.identificacao,
      lugares: values.lugares,
      formato: values.formato,
    })
  })

  // The dialog is portaled but React events still bubble to the station
  // form: stop the submit here so it never saves the station.
  function on_form_submit(event: FormEvent<HTMLFormElement>) {
    event.stopPropagation()
    return submit(event)
  }

  const field = (name: string) => `${id}-${name}`

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form noValidate onSubmit={on_form_submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{is_edit ? 'Editar mesa' : 'Nova mesa'}</DialogTitle>
            <DialogDescription>
              Informe a identificação, os lugares e o formato da mesa.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={field('identificacao')}>Identificação</Label>
            <Input
              id={field('identificacao')}
              autoComplete="off"
              aria-invalid={Boolean(errors.identificacao)}
              {...register('identificacao')}
            />
            {errors.identificacao?.message && (
              <p className="text-sm text-destructive">
                {errors.identificacao.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={field('lugares')}>Lugares</Label>
              <Input
                id={field('lugares')}
                type="number"
                inputMode="numeric"
                aria-invalid={Boolean(errors.lugares)}
                {...register('lugares')}
              />
              {errors.lugares?.message && (
                <p className="text-sm text-destructive">
                  {errors.lugares.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={field('formato')}>Formato</Label>
              <Controller
                control={control}
                name="formato"
                render={({ field: formato }) => (
                  <Select
                    value={formato.value}
                    onValueChange={formato.onChange}
                  >
                    <SelectTrigger id={field('formato')}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DINING_TABLE_SHAPE_OPTIONS.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">
              {is_edit ? 'Salvar mesa' : 'Adicionar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
