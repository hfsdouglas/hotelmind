import { zodResolver } from '@hookform/resolvers/zod'
import type { Guest, GuestInput } from '@hotelmind/contracts'
import {
  Button,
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
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import {
  format_guest_cep,
  format_guest_phone,
} from '@/lib/guest_contact_format'
import {
  DOCUMENT_TYPE_OPTIONS,
  type GuestFormData,
  guestFormSchema,
  SEX_OPTIONS,
  to_guest_form_values,
  to_guest_input,
} from '@/schemas/guests/guest_schema'

const LIST_PATH = '/recepcao/hospedes'
const NONE = 'none'

export interface GuestFormProps {
  title: string
  defaultValues?: Guest
  onSubmit: (input: GuestInput) => void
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

export function GuestForm({
  title,
  defaultValues,
  onSubmit,
  isPending = false,
}: GuestFormProps) {
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<GuestFormData>({
    resolver: zodResolver(guestFormSchema as never),
    defaultValues: to_guest_form_values(defaultValues),
  })

  function text_input(
    name: keyof GuestFormData,
    props: ComponentProps<typeof Input> = {}
  ) {
    return (
      <Input
        id={name}
        aria-invalid={Boolean(errors[name])}
        disabled={isPending}
        {...props}
        {...register(name)}
      />
    )
  }

  return (
    <CrudFormLayout
      title={title}
      backTo={LIST_PATH}
      onSubmit={handleSubmit(data => onSubmit(to_guest_input(data)))}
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
            {text_input('data_nascimento', { type: 'date' })}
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
                    field.onChange(format_guest_phone(e.target.value))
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
            {text_input('cidade')}
          </Field>

          <Field id="estado" label="UF" error={errors.estado}>
            {text_input('estado', { maxLength: 2 })}
          </Field>

          <Field id="cep" label="CEP" error={errors.cep}>
            <Controller
              name="cep"
              control={control}
              render={({ field }) => (
                <Input
                  id="cep"
                  inputMode="text"
                  aria-invalid={Boolean(errors.cep)}
                  disabled={isPending}
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={e =>
                    field.onChange(
                      format_guest_cep(
                        e.target.value,
                        getValues('pais_residencia')
                      )
                    )
                  }
                />
              )}
            />
          </Field>

          <Field
            id="pais_residencia"
            label="País de residência"
            error={errors.pais_residencia}
            className="md:col-span-2"
          >
            <Input
              id="pais_residencia"
              aria-invalid={Boolean(errors.pais_residencia)}
              disabled={isPending}
              {...register('pais_residencia', {
                // Re-masks the CEP on every keystroke of the country.
                onChange: event =>
                  setValue(
                    'cep',
                    format_guest_cep(getValues('cep'), event.target.value)
                  ),
              })}
            />
          </Field>
        </section>
      </div>
    </CrudFormLayout>
  )
}
