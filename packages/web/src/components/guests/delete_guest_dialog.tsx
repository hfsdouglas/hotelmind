import type { Guest } from '@hotelmind/contracts'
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
import { api_error_message, useDeleteGuest } from '@/hooks/use_guests'

export interface DeleteGuestDialogProps {
  guest: Pick<Guest, 'id' | 'nome_completo'>
  onClose: () => void
}

export function DeleteGuestDialog({ guest, onClose }: DeleteGuestDialogProps) {
  const mutation = useDeleteGuest()

  function confirm() {
    mutation.mutate(guest.id, {
      onSuccess: () => {
        toast.success('Hóspede excluído.')
        onClose()
      },
      onError: error => {
        toast.error(api_error_message(error, 'Erro ao excluir hóspede.'))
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
          <AlertDialogTitle>Excluir hóspede</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir o cadastro de{' '}
            <strong>{guest.nome_completo}</strong>? Esta ação não pode ser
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
