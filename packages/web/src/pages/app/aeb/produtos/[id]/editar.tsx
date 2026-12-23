import type { ProdutoInput } from '@hotelmind/contracts'
import { Skeleton } from '@hotelmind/ui'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ProdutoForm } from '@/components/produtos/produto_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { useProduto, useUpdateProduto } from '@/hooks/use_produtos'

export function EditarProdutoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: produto, isPending, error } = useProduto(id)
  const update = useUpdateProduto(id ?? '')
  usePageTitle(produto ? `Editar produto - ${produto.nome}` : 'Editar produto')

  if (isPending) return <Skeleton className="h-64" />

  if (error || !produto) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-destructive">
          Produto não encontrado.
        </p>
        <Link to="/aeb/produtos" className="text-sm underline">
          Voltar para a listagem
        </Link>
      </div>
    )
  }

  function salvar(input: ProdutoInput) {
    update.mutate(input, {
      onSuccess: () => {
        toast.success('Produto atualizado com sucesso.')
        navigate('/aeb/produtos')
      },
      onError: erro => toast.error(erro.message),
    })
  }

  return (
    <ProdutoForm
      titulo="Editar produto"
      produto={produto}
      isPending={update.isPending}
      onSubmit={salvar}
    />
  )
}
