import {
  Checkbox,
  Input,
  Label,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@hotelmind/ui'
import { Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { Controller, type FieldPath, useFormContext } from 'react-hook-form'
import {
  format_cents_to_currency,
  parse_currency_to_cents,
} from '@/hooks/use_currency_mask'
import type { ProdutoFormData } from '@/schemas/produtos/produto_schema'

type Caminho = FieldPath<ProdutoFormData>

interface CampoProps {
  id: string
  rotulo: string
  erro?: string
  /** Explicação exibida no ícone ao lado do rótulo. */
  ajuda?: ReactNode
  className?: string
  children: ReactNode
}

export function Campo({
  id,
  rotulo,
  erro,
  ajuda,
  className,
  children,
}: CampoProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <div className="flex items-center gap-1">
        <Label htmlFor={id}>{rotulo}</Label>
        {ajuda && (
          <Tooltip>
            <TooltipTrigger
              type="button"
              aria-label={`Sobre ${rotulo}`}
              className="text-muted-foreground"
            >
              <Info className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{ajuda}</TooltipContent>
          </Tooltip>
        )}
      </div>
      {children}
      {erro && <p className="text-sm text-destructive">{erro}</p>}
    </div>
  )
}

/** Bloco do formulário, dentro do card único do cadastro. */
export function Secao({
  titulo,
  children,
}: {
  titulo: string
  children: ReactNode
}) {
  return (
    <fieldset className="border-t border-border pt-5">
      <legend className="float-left mb-4 w-full text-base font-semibold">
        {titulo}
      </legend>
      <div className="clear-both grid gap-5 md:grid-cols-4">{children}</div>
    </fieldset>
  )
}

/** Grupo de campos com título próprio, dentro de uma seção. */
export function Subsecao({
  titulo,
  children,
}: {
  titulo: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 border-t border-dashed border-border pt-4 md:col-span-4">
      <h3 className="text-sm font-semibold text-muted-foreground">{titulo}</h3>
      <div className="grid gap-5 md:grid-cols-4">{children}</div>
    </div>
  )
}

interface CampoDoFormProps {
  nome: Caminho
  rotulo: string
}

/** Entrada em reais preenchida da direita para a esquerda (centavos). */
export function CampoMoeda({
  nome,
  rotulo,
  onDigitar,
}: CampoDoFormProps & { onDigitar?: () => void }) {
  const { control } = useFormContext<ProdutoFormData>()

  return (
    <Controller
      name={nome}
      control={control}
      render={({ field, fieldState }) => (
        <Campo id={nome} rotulo={rotulo} erro={fieldState.error?.message}>
          <Input
            id={nome}
            inputMode="numeric"
            value={format_cents_to_currency(Number(field.value) * 100)}
            onChange={event => {
              const centavos = parse_currency_to_cents(event.target.value)
              field.onChange(centavos / 100)
              onDigitar?.()
            }}
          />
        </Campo>
      )}
    />
  )
}

export function CampoAliquota({
  nome,
  rotulo,
  minimo = 0,
  maximo = 100,
  onDigitar,
}: CampoDoFormProps & {
  minimo?: number
  maximo?: number
  onDigitar?: () => void
}) {
  const { register, getFieldState, formState } =
    useFormContext<ProdutoFormData>()
  const erro = getFieldState(nome, formState).error?.message

  return (
    <Campo id={nome} rotulo={`${rotulo} (%)`} erro={erro}>
      <Input
        id={nome}
        type="number"
        min={minimo}
        max={maximo}
        step="0.01"
        {...register(nome, {
          setValueAs: v => (v === '' ? 0 : Number(v)),
          onChange: () => onDigitar?.(),
        })}
      />
    </Campo>
  )
}

export function CampoTexto({
  nome,
  rotulo,
  placeholder,
}: CampoDoFormProps & { placeholder?: string }) {
  const { register, getFieldState, formState } =
    useFormContext<ProdutoFormData>()
  const erro = getFieldState(nome, formState).error?.message

  return (
    <Campo id={nome} rotulo={rotulo} erro={erro}>
      <Input id={nome} placeholder={placeholder} {...register(nome)} />
    </Campo>
  )
}

export function CampoMarcacao({
  nome,
  rotulo,
  className,
}: CampoDoFormProps & { className?: string }) {
  const { control } = useFormContext<ProdutoFormData>()

  return (
    <Controller
      name={nome}
      control={control}
      render={({ field }) => (
        <div className={`flex items-center gap-2 ${className ?? ''}`}>
          <Checkbox
            id={nome}
            checked={field.value === true}
            onCheckedChange={marcado => field.onChange(marcado === true)}
          />
          <Label htmlFor={nome} className="cursor-pointer">
            {rotulo}
          </Label>
        </div>
      )}
    />
  )
}
