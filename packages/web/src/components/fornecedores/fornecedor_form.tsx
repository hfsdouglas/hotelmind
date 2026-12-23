import { zodResolver } from '@hookform/resolvers/zod'
import type { Fornecedor, FornecedorInput } from '@hotelmind/contracts'
import { Checkbox, Input, Label } from '@hotelmind/ui'
import { Controller, useForm } from 'react-hook-form'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { Campo } from '@/components/produtos/produto_campos'
import {
  type FornecedorFormData,
  fornecedorSchema,
} from '@/schemas/fornecedores/fornecedor_schema'

interface FornecedorFormProps {
  titulo: string
  /** Registro em edição; ausente no cadastro. */
  fornecedor?: Fornecedor
  isPending: boolean
  onSubmit: (input: FornecedorInput) => void
}

function valores_iniciais(fornecedor?: Fornecedor): FornecedorFormData {
  if (!fornecedor) {
    return {
      nome: '',
      cnpj: '',
      telefone: '',
      email: '',
      ativo: true,
    }
  }
  const { id: _id, ...dados } = fornecedor
  return dados
}

export function FornecedorForm({
  titulo,
  fornecedor,
  isPending,
  onSubmit,
}: FornecedorFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FornecedorFormData>({
    resolver: zodResolver(fornecedorSchema),
    defaultValues: valores_iniciais(fornecedor),
  })

  return (
    <CrudFormLayout
      title={titulo}
      backTo="/aeb/fornecedores"
      cardTitle="Dados do fornecedor"
      onSubmit={handleSubmit(onSubmit)}
      actions={<SaveButton isPending={isPending} />}
    >
      <div className="grid gap-5 md:grid-cols-4">
        <Campo
          id="nome"
          rotulo="Nome *"
          erro={errors.nome?.message}
          className="md:col-span-3"
        >
          <Input id="nome" {...register('nome')} />
        </Campo>
        <Campo
          id="cnpj"
          rotulo="CNPJ"
          erro={errors.cnpj?.message}
          className="md:col-span-1"
        >
          <Input id="cnpj" {...register('cnpj')} />
        </Campo>
        <Campo
          id="telefone"
          rotulo="Telefone"
          erro={errors.telefone?.message}
          className="md:col-span-1"
        >
          <Input id="telefone" {...register('telefone')} />
        </Campo>
        <Campo
          id="email"
          rotulo="E-mail"
          erro={errors.email?.message}
          className="md:col-span-3"
        >
          <Input id="email" type="email" {...register('email')} />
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
                Fornecedor ativo
              </Label>
            </div>
          )}
        />
      </div>
    </CrudFormLayout>
  )
}
