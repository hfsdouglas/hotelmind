import type { ProdutoInput } from '@hotelmind/contracts'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ProdutoForm } from '@/components/produtos/produto_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { useCreateProduto } from '@/hooks/use_produtos'

export function NovoProdutoPage() {
  usePageTitle('Novo produto')
  const navigate = useNavigate()
  const create = useCreateProduto()

  function salvar(input: ProdutoInput) {
    create.mutate(input, {
      onSuccess: () => {
        toast.success('Produto cadastrado com sucesso.')
        navigate('/aeb/produtos')
      },
      onError: error => toast.error(error.message),
    })
  }

  return (
    <ProdutoForm
      titulo="Novo produto"
      isPending={create.isPending}
      onSubmit={salvar}
    />
  )
}
