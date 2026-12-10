import type { HospedeInput } from '@hotelmind/contracts'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { HospedeForm } from '@/components/hospedes/hospede_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { api_error_message, useCreateHospede } from '@/hooks/use_hospedes'

export function NewHospedePage() {
  usePageTitle('Novo hóspede')
  const navigate = useNavigate()
  const mutation = useCreateHospede()

  function submit(input: HospedeInput) {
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
    <HospedeForm
      title="Novo hóspede"
      onSubmit={submit}
      isPending={mutation.isPending}
    />
  )
}
