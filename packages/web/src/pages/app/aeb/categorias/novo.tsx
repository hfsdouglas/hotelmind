import type { CategoriaProdutoInput } from '@hotelmind/contracts'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { CategoriaProdutoForm } from '@/components/categorias_produtos/categoria_produto_form'
import { useCreateCategoriaProduto } from '@/hooks/use_categorias_produtos'
import { usePageTitle } from '@/hooks/use_document_title'

export function NovaCategoriaProdutoPage() {
  usePageTitle('Nova categoria')
  const navigate = useNavigate()
  const create = useCreateCategoriaProduto()

  function salvar(input: CategoriaProdutoInput) {
    create.mutate(input, {
      onSuccess: () => {
        toast.success('Categoria cadastrada com sucesso.')
        navigate('/aeb/categorias')
      },
      onError: error => toast.error(error.message),
    })
  }

  return (
    <CategoriaProdutoForm
      titulo="Nova categoria"
      isPending={create.isPending}
      onSubmit={salvar}
    />
  )
}
