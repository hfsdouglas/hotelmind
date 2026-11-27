import type { GuestInput } from '@hotelmind/contracts'
import { Button } from '@hotelmind/ui'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { GuestForm } from '@/components/guests/guest_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { api_error_message, useGuest, useUpdateGuest } from '@/hooks/use_guests'

export function EditGuestPage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: guest, error, isLoading } = useGuest(id)
  const mutation = useUpdateGuest(id)

  usePageTitle(
    guest ? `Editar hóspede - ${guest.nome_completo}` : 'Editar hóspede'
  )

  function submit(input: GuestInput) {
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

  if (error || !guest) {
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
    <GuestForm
      title="Editar hóspede"
      defaultValues={guest}
      onSubmit={submit}
      isPending={mutation.isPending}
    />
  )
}
