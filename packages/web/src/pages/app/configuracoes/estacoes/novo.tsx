import type { StationUpdateInput } from '@hotelmind/contracts'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { StationForm } from '@/components/stations/station_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { api_error_message, useCreateStation } from '@/hooks/use_stations'

export function NewStationPage() {
  usePageTitle('Nova Estação')
  const navigate = useNavigate()
  const mutation = useCreateStation()

  function submit(input: StationUpdateInput) {
    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Estação criada.')
        navigate('/configuracoes/estacoes')
      },
      onError: error =>
        toast.error(api_error_message(error, 'Erro ao criar estação.')),
    })
  }

  return (
    <StationForm
      title="Nova Estação"
      onSubmit={submit}
      isPending={mutation.isPending}
    />
  )
}
