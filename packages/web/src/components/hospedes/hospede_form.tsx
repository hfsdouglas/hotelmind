import { zodResolver } from '@hookform/resolvers/zod'
import type {
  CepLookupResult,
  Hospede,
  HospedeInput,
} from '@hotelmind/contracts'
import {
  Button,
  DatePicker,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import type { ComponentProps, ReactNode } from 'react'
import { Controller, type FieldError, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { lookup_cep } from '@/api/ceps.service'
import { CepField } from '@/components/address/cep_field'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { format_hospede_phone } from '@/lib/contato_hospede_format'
import {
  DOCUMENT_TYPE_OPTIONS,
  type HospedeFormData,
  hospedeFormSchema,
  SEX_OPTIONS,
  to_hospede_form_values,
  to_hospede_input,
} from '@/schemas/hospedes/hospede_schema'

const LIST_PATH = '/recepcao/hospedes'

type HospedeTextField = Exclude<keyof HospedeFormData, 'estrangeiro' | 'cmun'>
const NONE = 'none'
const PRIMEIRO_MES_NASCIMENTO = new Date(1900, 0)

export interface HospedeFormProps {
  title: string
  defaultValues?: Hospede
  onSubmit: (input: HospedeInput) => void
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

export function HospedeForm({
  title,
  defaultValues,
  onSubmit,
  isPending = false,
}: HospedeFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<HospedeFormData>({
    resolver: zodResolver(hospedeFormSchema),
    defaultValues: to_hospede_form_values(defaultValues),
  })

  const cep = watch('cep')
  const estrangeiro = watch('estrangeiro')
  const set_options = { shouldDirty: true } as const
  /** A city or UF edited after a lookup no longer matches the IBGE code. */
  const clear_cmun = { onChange: () => setValue('cmun', null) }

  function fill_address(result: CepLookupResult) {
    setValue('logradouro', result.logradouro ?? '', set_options)
    setValue('bairro', result.bairro ?? '', set_options)
    setValue('cidade', result.cidade ?? '', set_options)
    setValue('estado', result.estado ?? '', set_options)
    setValue('pais_residencia', 'Brasil', set_options)
    setValue('cmun', result.cmun, set_options)
  }

  function text_input(
    name: HospedeTextField,
    props: ComponentProps<typeof Input> = {},
    options: { onChange?: () => void } = {}
  ) {
    return (
      <Input
        id={name}
        aria-invalid={Boolean(errors[name])}
        disabled={isPending}
        {...props}
        {...register(name, options)}
      />
    )
  }

  return (
    <CrudFormLayout
      title={title}
      backTo={LIST_PATH}
      onSubmit={handleSubmit(data => onSubmit(to_hospede_input(data)))}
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
        <section className="grid gap-4 md:grid-cols-2">
          <h2 className="text-base font-semibold md:col-span-2">
            Dados pessoais
          </h2>
          <Field
            id="nome_completo"
            label="Nome completo *"
            error={errors.nome_completo}
            className="md:col-span-2"
          >
            {text_input('nome_completo', { autoComplete: 'off' })}
          </Field>

          <Field
            id="tipo_documento"
            label="Tipo de documento"
            error={errors.tipo_documento}
          >
            <Controller
              name="tipo_documento"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value || NONE}
                  onValueChange={v =>
                    field.onChange(v === NONE ? '' : (v as typeof field.value))
                  }
                  disabled={isPending}
                >
                  <SelectTrigger id="tipo_documento">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Não informado</SelectItem>
                    {DOCUMENT_TYPE_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field
            id="numero_documento"
            label="Número do documento"
            error={errors.numero_documento}
          >
            {text_input('numero_documento')}
          </Field>

          <Field
            id="data_nascimento"
            label="Data de nascimento"
            error={errors.data_nascimento}
          >
            <Controller
              name="data_nascimento"
              control={control}
              render={({ field }) => (
                <DatePicker
                  id="data_nascimento"
                  aria-invalid={Boolean(errors.data_nascimento)}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isPending}
                  startMonth={PRIMEIRO_MES_NASCIMENTO}
                  endMonth={new Date()}
                  maxDate={new Date()}
                />
              )}
            />
          </Field>

          <Field id="sexo" label="Sexo" error={errors.sexo}>
            <Controller
              name="sexo"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value || NONE}
                  onValueChange={v => field.onChange(v === NONE ? '' : v)}
                  disabled={isPending}
                >
                  <SelectTrigger id="sexo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Não informado</SelectItem>
                    {SEX_OPTIONS.map(option => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          <Field
            id="nacionalidade"
            label="Nacionalidade"
            error={errors.nacionalidade}
          >
            {text_input('nacionalidade')}
          </Field>

          <Field id="profissao" label="Profissão" error={errors.profissao}>
            {text_input('profissao')}
          </Field>

          <Field id="telefone" label="Telefone" error={errors.telefone}>
            <Controller
              name="telefone"
              control={control}
              render={({ field }) => (
                <Input
                  id="telefone"
                  type="tel"
                  inputMode="tel"
                  placeholder="(00) 00000-0000"
                  aria-invalid={Boolean(errors.telefone)}
                  disabled={isPending}
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={e =>
                    field.onChange(format_hospede_phone(e.target.value))
                  }
                />
              )}
            />
          </Field>

          <Field id="email" label="E-mail" error={errors.email}>
            {text_input('email', { inputMode: 'email', autoComplete: 'email' })}
          </Field>
        </section>

        <section className="grid gap-4 border-t pt-6 md:grid-cols-4">
          <h2 className="text-base font-semibold md:col-span-4">Endereço</h2>
          <CepField
            id="cep"
            className="md:col-span-4 md:max-w-md"
            cep={cep}
            estrangeiro={estrangeiro}
            onCepChange={value => {
              setValue('cep', value, set_options)
              setValue('cmun', null)
            }}
            onEstrangeiroChange={value => {
              setValue('estrangeiro', value, set_options)
              if (value) setValue('cmun', null)
            }}
            onAddressFound={fill_address}
            fetcher={lookup_cep}
            disabled={isPending}
            error={errors.cep?.message}
          />

          <Field
            id="logradouro"
            label="Logradouro"
            error={errors.logradouro}
            className="md:col-span-3"
          >
            {text_input('logradouro')}
          </Field>

          <Field
            id="numero_endereco"
            label="Número"
            error={errors.numero_endereco}
          >
            {text_input('numero_endereco')}
          </Field>

          <Field
            id="complemento"
            label="Complemento"
            error={errors.complemento}
            className="md:col-span-2"
          >
            {text_input('complemento')}
          </Field>

          <Field
            id="bairro"
            label="Bairro"
            error={errors.bairro}
            className="md:col-span-2"
          >
            {text_input('bairro')}
          </Field>

          <Field
            id="cidade"
            label="Cidade"
            error={errors.cidade}
            className="md:col-span-2"
          >
            {text_input('cidade', {}, clear_cmun)}
          </Field>

          <Field id="estado" label="UF" error={errors.estado}>
            {text_input('estado', { maxLength: 2 }, clear_cmun)}
          </Field>

          <Field
            id="pais_residencia"
            label="País de residência"
            error={errors.pais_residencia}
            className="md:col-span-2"
          >
            {text_input('pais_residencia')}
          </Field>
        </section>
      </div>
    </CrudFormLayout>
  )
}
