import type { GuestInput } from '@hotelmind/contracts'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { GuestForm } from '@/components/guests/guest_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { api_error_message, useCreateGuest } from '@/hooks/use_guests'

export function NewGuestPage() {
  usePageTitle('Novo hóspede')
  const navigate = useNavigate()
  const mutation = useCreateGuest()

  function submit(input: GuestInput) {
    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Hóspede cadastrado.')
        navigate('/recepcao/hospedes')
      },
      onError: error =>
        toast.error(api_error_message(error, 'Erro ao cadastrar hóspede.')),
    })
  }

  return (
    <GuestForm
      title="Novo hóspede"
      onSubmit={submit}
      isPending={mutation.isPending}
    />
  )
}
