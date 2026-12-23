import { zodResolver } from '@hookform/resolvers/zod'
import type { Unidade, UnidadeInput } from '@hotelmind/contracts'
import { Checkbox, Input, Label } from '@hotelmind/ui'
import { Controller, useForm } from 'react-hook-form'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { Campo } from '@/components/produtos/produto_campos'
import {
  type UnidadeFormData,
  unidadeSchema,
} from '@/schemas/unidades/unidade_schema'

interface UnidadeFormProps {
  titulo: string
  /** Registro em edição; ausente no cadastro. */
  unidade?: Unidade
  isPending: boolean
  onSubmit: (input: UnidadeInput) => void
}

function valores_iniciais(unidade?: Unidade): UnidadeFormData {
  if (!unidade) {
    return { sigla: '', nome: '', ativo: true }
  }
  const { id: _id, ...dados } = unidade
  return dados
}

export function UnidadeForm({
  titulo,
  unidade,
  isPending,
  onSubmit,
}: UnidadeFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<UnidadeFormData>({
    resolver: zodResolver(unidadeSchema),
    defaultValues: valores_iniciais(unidade),
  })

  return (
    <CrudFormLayout
      title={titulo}
      backTo="/aeb/unidades"
      cardTitle="Dados da unidade"
      onSubmit={handleSubmit(onSubmit)}
      actions={<SaveButton isPending={isPending} />}
    >
      <div className="grid gap-5 md:grid-cols-4">
        <Campo
          id="sigla"
          rotulo="Sigla *"
          erro={errors.sigla?.message}
          className="md:col-span-1"
        >
          <Input id="sigla" maxLength={6} {...register('sigla')} />
        </Campo>
        <Campo
          id="nome"
          rotulo="Nome *"
          erro={errors.nome?.message}
          className="md:col-span-3"
        >
          <Input id="nome" {...register('nome')} />
        </Campo>
        <Controller
          name="ativo"
          control={control}
          render={({ field }) => (
            <div className="flex items-center gap-2 md:col-span-4">
              <Checkbox
                id="ativo"
                checked={field.value}
                onCheckedChange={marcado => field.onChange(marcado === true)}
              />
              <Label htmlFor="ativo" className="cursor-pointer">
                Unidade ativa
              </Label>
            </div>
          )}
        />
      </div>
    </CrudFormLayout>
  )
}
