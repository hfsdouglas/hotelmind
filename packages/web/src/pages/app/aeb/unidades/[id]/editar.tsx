import type { UnidadeInput } from '@hotelmind/contracts'
import { Skeleton } from '@hotelmind/ui'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { UnidadeForm } from '@/components/unidades/unidade_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { useUnidade, useUpdateUnidade } from '@/hooks/use_unidades'

export function EditarUnidadePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: unidade, isPending, error } = useUnidade(id)
  const update = useUpdateUnidade(id ?? '')
  usePageTitle('Editar unidade')

  if (isPending) return <Skeleton className="h-64" />

  if (error || !unidade) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-destructive">
          Unidade não encontrada.
        </p>
        <Link to="/aeb/unidades" className="text-sm underline">
          Voltar para a listagem
        </Link>
      </div>
    )
  }

  function salvar(input: UnidadeInput) {
    update.mutate(input, {
      onSuccess: () => {
        toast.success('Unidade atualizada com sucesso.')
        navigate('/aeb/unidades')
      },
      onError: erro => toast.error(erro.message),
    })
  }

  return (
    <UnidadeForm
      titulo="Editar unidade"
      unidade={unidade}
      isPending={update.isPending}
      onSubmit={salvar}
    />
  )
}
