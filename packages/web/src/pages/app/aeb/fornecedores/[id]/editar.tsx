import type { FornecedorInput } from '@hotelmind/contracts'
import { Skeleton } from '@hotelmind/ui'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FornecedorForm } from '@/components/fornecedores/fornecedor_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { useFornecedor, useUpdateFornecedor } from '@/hooks/use_fornecedores'

export function EditarFornecedorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: fornecedor, isPending, error } = useFornecedor(id)
  const update = useUpdateFornecedor(id ?? '')
  usePageTitle('Editar fornecedor')

  if (isPending) return <Skeleton className="h-64" />

  if (error || !fornecedor) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-destructive">
          Fornecedor não encontrado.
        </p>
        <Link to="/aeb/fornecedores" className="text-sm underline">
          Voltar para a listagem
        </Link>
      </div>
    )
  }

  function salvar(input: FornecedorInput) {
    update.mutate(input, {
      onSuccess: () => {
        toast.success('Fornecedor atualizado com sucesso.')
        navigate('/aeb/fornecedores')
      },
      onError: erro => toast.error(erro.message),
    })
  }

  return (
    <FornecedorForm
      titulo="Editar fornecedor"
      fornecedor={fornecedor}
      isPending={update.isPending}
      onSubmit={salvar}
    />
  )
}
