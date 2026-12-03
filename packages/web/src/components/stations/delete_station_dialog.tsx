import type { StationSummary } from '@hotelmind/contracts'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
} from '@hotelmind/ui'
import { toast } from 'sonner'
import { api_error_message, useDeleteStation } from '@/hooks/use_stations'

export interface DeleteStationDialogProps {
  station: Pick<StationSummary, 'id' | 'descricao'>
  onClose: () => void
}

export function DeleteStationDialog({
  station,
  onClose,
}: DeleteStationDialogProps) {
  const mutation = useDeleteStation()

  function confirm() {
    mutation.mutate(station.id, {
      onSuccess: () => {
        toast.success('Estação excluída.')
        onClose()
      },
      onError: error => {
        toast.error(api_error_message(error, 'Erro ao excluir estação.'))
        onClose()
      },
    })
  }

  return (
    <AlertDialog
      open
      onOpenChange={open => {
        if (!open && !mutation.isPending) onClose()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir estação</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir a estação{' '}
            <strong>{station.descricao}</strong>? Esta ação não pode ser
            desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>
            Cancelar
          </AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={confirm}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Excluindo...' : 'Excluir'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
