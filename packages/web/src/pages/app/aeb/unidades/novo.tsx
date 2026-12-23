import type { UnidadeInput } from '@hotelmind/contracts'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { UnidadeForm } from '@/components/unidades/unidade_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { useCreateUnidade } from '@/hooks/use_unidades'

export function NovaUnidadePage() {
  usePageTitle('Nova unidade')
  const navigate = useNavigate()
  const create = useCreateUnidade()

  function salvar(input: UnidadeInput) {
    create.mutate(input, {
      onSuccess: () => {
        toast.success('Unidade cadastrada com sucesso.')
        navigate('/aeb/unidades')
      },
      onError: error => toast.error(error.message),
    })
  }

  return (
    <UnidadeForm
      titulo="Nova unidade"
      isPending={create.isPending}
      onSubmit={salvar}
    />
  )
}
