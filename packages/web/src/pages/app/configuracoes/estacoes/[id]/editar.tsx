import type { StationUpdateInput } from '@hotelmind/contracts'
import { Button } from '@hotelmind/ui'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StationForm } from '@/components/stations/station_form'
import { usePageTitle } from '@/hooks/use_document_title'
import {
  api_error_message,
  useStation,
  useUpdateStation,
} from '@/hooks/use_stations'

const LIST_PATH = '/configuracoes/estacoes'

export function EditStationPage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: station, error, isLoading } = useStation(id)
  const mutation = useUpdateStation(id)

  usePageTitle(
    station ? `Editar Estação - ${station.descricao}` : 'Editar Estação'
  )

  function submit(input: StationUpdateInput) {
    mutation.mutate(input, {
      onSuccess: () => {
        toast.success('Estação atualizada.')
        navigate(LIST_PATH)
      },
      onError: err =>
        toast.error(api_error_message(err, 'Erro ao atualizar estação.')),
    })
  }

  if (isLoading) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Carregando estação...
      </p>
    )
  }

  if (error || !station) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-destructive">
          {api_error_message(error, 'Não foi possível carregar a estação.')}
        </p>
        <Button variant="outline" asChild>
          <Link to={LIST_PATH}>Voltar para a lista</Link>
        </Button>
      </div>
    )
  }

  return (
    <StationForm
      key={station.id}
      title="Editar Estação"
      defaultValues={station}
      onSubmit={submit}
      isPending={mutation.isPending}
    />
  )
}
