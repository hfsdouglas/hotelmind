import type { FornecedorInput } from '@hotelmind/contracts'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { FornecedorForm } from '@/components/fornecedores/fornecedor_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { useCreateFornecedor } from '@/hooks/use_fornecedores'

export function NovoFornecedorPage() {
  usePageTitle('Novo fornecedor')
  const navigate = useNavigate()
  const create = useCreateFornecedor()

  function salvar(input: FornecedorInput) {
    create.mutate(input, {
      onSuccess: () => {
        toast.success('Fornecedor cadastrado com sucesso.')
        navigate('/aeb/fornecedores')
      },
      onError: error => toast.error(error.message),
    })
  }

  return (
    <FornecedorForm
      titulo="Novo fornecedor"
      isPending={create.isPending}
      onSubmit={salvar}
    />
  )
}
