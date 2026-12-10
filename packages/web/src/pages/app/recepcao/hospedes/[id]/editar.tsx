import type { HospedeInput } from '@hotelmind/contracts'
import { Button } from '@hotelmind/ui'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { HospedeForm } from '@/components/hospedes/hospede_form'
import { usePageTitle } from '@/hooks/use_document_title'
import {
  api_error_message,
  useHospede,
  useUpdateHospede,
} from '@/hooks/use_hospedes'

export function EditHospedePage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: hospede, error, isLoading } = useHospede(id)
  const mutation = useUpdateHospede(id)

  usePageTitle(
    hospede ? `Editar hóspede - ${hospede.nome_completo}` : 'Editar hóspede'
  )

  function submit(input: HospedeInput) {
    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Hóspede atualizado.')
        navigate('/recepcao/hospedes')
      },
      onError: err =>
        toast.error(api_error_message(err, 'Erro ao atualizar hóspede.')),
    })
  }

  if (isLoading) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Carregando hóspede...
      </p>
    )
  }

  if (error || !hospede) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-destructive">
          {api_error_message(error, 'Não foi possível carregar o hóspede.')}
        </p>
        <Button variant="outline" asChild>
          <Link to="/recepcao/hospedes">Voltar para a lista</Link>
        </Button>
      </div>
    )
  }

  return (
    <HospedeForm
      title="Editar hóspede"
      defaultValues={hospede}
      onSubmit={submit}
      isPending={mutation.isPending}
    />
  )
}
