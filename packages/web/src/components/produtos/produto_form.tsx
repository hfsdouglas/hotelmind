import { zodResolver } from '@hookform/resolvers/zod'
import type { Produto, ProdutoInput } from '@hotelmind/contracts'
import { Input, Textarea } from '@hotelmind/ui'
import { FormProvider, useForm } from 'react-hook-form'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { useCategoriasProdutos } from '@/hooks/use_categorias_produtos'
import { useUnidades } from '@/hooks/use_unidades'
import {
  IMPOSTOS_COMPRA_PADRAO,
  IMPOSTOS_VENDA_PADRAO,
  type ProdutoFormData,
  produtoSchema,
} from '@/schemas/produtos/produto_schema'
import { CampoCadastro } from './campo_cadastro'
import { Campo, CampoMarcacao } from './produto_campos'
import { SecaoCustos } from './secao_custos'
import { SecaoFornecedores } from './secao_fornecedores'
import { SecaoImpostosCompra } from './secao_impostos_compra'
import { SecaoImpostosVenda } from './secao_impostos_venda'
import { SecaoPrecos } from './secao_precos'

interface ProdutoFormProps {
  titulo: string
  /** Produto em edição; ausente no cadastro. */
  produto?: Produto
  isPending: boolean
  onSubmit: (input: ProdutoInput) => void
}

function valores_iniciais(produto?: Produto): ProdutoFormData {
  if (!produto) {
    return {
      sku: '',
      nome: '',
      categoria_id: '',
      unidade_id: '',
      impostos_compra: IMPOSTOS_COMPRA_PADRAO,
      custo: 0,
      frete: 0,
      seguro: 0,
      outras_despesas: 0,
      desconto: 0,
      impostos_venda: IMPOSTOS_VENDA_PADRAO,
      markup: 0,
      preco_venda: 0,
      base_preco: 'markup',
      descricao: '',
      producao_propria: false,
      ativo: true,
    }
  }
  const { id: _id, custo_final: _custo_final, ...dados } = produto
  return { ...dados, descricao: produto.descricao ?? '' }
}

export function ProdutoForm({
  titulo,
  produto,
  isPending,
  onSubmit,
}: ProdutoFormProps) {
  const form = useForm<ProdutoFormData>({
    resolver: zodResolver(produtoSchema),
    defaultValues: valores_iniciais(produto),
  })
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form

  const { data: categorias } = useCategoriasProdutos()
  const { data: unidades } = useUnidades()

  function salvar(data: ProdutoFormData) {
    onSubmit({ ...data, descricao: data.descricao || null })
  }

  return (
    <CrudFormLayout
      title={titulo}
      backTo="/aeb/produtos"
      cardTitle="Dados do produto"
      onSubmit={handleSubmit(salvar)}
      actions={<SaveButton isPending={isPending} />}
    >
      <FormProvider {...form}>
        <div className="flex flex-col gap-6">
          <div className="grid gap-5 md:grid-cols-4">
            <Campo id="sku" rotulo="SKU *" erro={errors.sku?.message}>
              <Input id="sku" {...register('sku')} />
            </Campo>
            <Campo
              id="nome"
              rotulo="Nome *"
              erro={errors.nome?.message}
              className="md:col-span-3"
            >
              <Input id="nome" {...register('nome')} />
            </Campo>
            <CampoCadastro
              nome="categoria_id"
              rotulo="Categoria *"
              registros={categorias?.data}
            />
            <CampoCadastro
              nome="unidade_id"
              rotulo="Unidade *"
              registros={unidades?.data}
            />
            <Campo
              id="descricao"
              rotulo="Descrição"
              erro={errors.descricao?.message}
              className="md:col-span-4"
            >
              <Textarea id="descricao" rows={3} {...register('descricao')} />
            </Campo>
            <div className="flex flex-wrap items-center gap-6 md:col-span-4">
              <CampoMarcacao nome="ativo" rotulo="Produto ativo" />
              <CampoMarcacao
                nome="producao_propria"
                rotulo="Produção própria"
              />
            </div>
          </div>
          <SecaoImpostosCompra />
          <SecaoCustos />
          <SecaoImpostosVenda />
          <SecaoPrecos />
          <SecaoFornecedores produto_id={produto?.id} />
        </div>
      </FormProvider>
    </CrudFormLayout>
  )
}
