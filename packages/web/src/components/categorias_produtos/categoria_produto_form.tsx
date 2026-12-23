import { zodResolver } from '@hookform/resolvers/zod'
import type {
  CategoriaProduto,
  CategoriaProdutoInput,
} from '@hotelmind/contracts'
import { Checkbox, Input, Label } from '@hotelmind/ui'
import { Controller, useForm } from 'react-hook-form'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { Campo } from '@/components/produtos/produto_campos'
import {
  type CategoriaProdutoFormData,
  categoriaProdutoSchema,
} from '@/schemas/categorias_produtos/categoria_produto_schema'

interface CategoriaProdutoFormProps {
  titulo: string
  /** Registro em edição; ausente no cadastro. */
  categoria?: CategoriaProduto
  isPending: boolean
  onSubmit: (input: CategoriaProdutoInput) => void
}

function valores_iniciais(
  categoria?: CategoriaProduto
): CategoriaProdutoFormData {
  if (!categoria) {
    return { nome: '', ativo: true }
  }
  const { id: _id, ...dados } = categoria
  return dados
}

export function CategoriaProdutoForm({
  titulo,
  categoria,
  isPending,
  onSubmit,
}: CategoriaProdutoFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CategoriaProdutoFormData>({
    resolver: zodResolver(categoriaProdutoSchema),
    defaultValues: valores_iniciais(categoria),
  })

  return (
    <CrudFormLayout
      title={titulo}
      backTo="/aeb/categorias"
      cardTitle="Dados da categoria"
      onSubmit={handleSubmit(onSubmit)}
      actions={<SaveButton isPending={isPending} />}
    >
      <div className="grid gap-5 md:grid-cols-4">
        <Campo
          id="nome"
          rotulo="Nome *"
          erro={errors.nome?.message}
          className="md:col-span-4"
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
                Categoria ativa
              </Label>
            </div>
          )}
        />
      </div>
    </CrudFormLayout>
  )
}
