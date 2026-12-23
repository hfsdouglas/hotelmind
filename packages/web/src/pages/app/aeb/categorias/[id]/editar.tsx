import type { CategoriaProdutoInput } from '@hotelmind/contracts'
import { Skeleton } from '@hotelmind/ui'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CategoriaProdutoForm } from '@/components/categorias_produtos/categoria_produto_form'
import {
  useCategoriaProduto,
  useUpdateCategoriaProduto,
} from '@/hooks/use_categorias_produtos'
import { usePageTitle } from '@/hooks/use_document_title'

export function EditarCategoriaProdutoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: categoria, isPending, error } = useCategoriaProduto(id)
  const update = useUpdateCategoriaProduto(id ?? '')
  usePageTitle('Editar categoria')

  if (isPending) return <Skeleton className="h-64" />

  if (error || !categoria) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-destructive">
          Categoria não encontrada.
        </p>
        <Link to="/aeb/categorias" className="text-sm underline">
          Voltar para a listagem
        </Link>
      </div>
    )
  }

  function salvar(input: CategoriaProdutoInput) {
    update.mutate(input, {
      onSuccess: () => {
        toast.success('Categoria atualizada com sucesso.')
        navigate('/aeb/categorias')
      },
      onError: erro => toast.error(erro.message),
    })
  }

  return (
    <CategoriaProdutoForm
      titulo="Editar categoria"
      categoria={categoria}
      isPending={update.isPending}
      onSubmit={salvar}
    />
  )
}
