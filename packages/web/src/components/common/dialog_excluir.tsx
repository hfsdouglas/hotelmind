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

interface DialogExcluirProps {
  titulo: string
  /** Nome do registro, destacado na pergunta. */
  nome: string
  isPending: boolean
  onConfirm: () => void
  onClose: () => void
}

export function DialogExcluir({
  titulo,
  nome,
  isPending,
  onConfirm,
  onClose,
}: DialogExcluirProps) {
  return (
    <AlertDialog
      open
      onOpenChange={open => {
        if (!open && !isPending) onClose()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir <strong>{nome}</strong>? Esta ação
            não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? 'Excluindo...' : 'Excluir'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
