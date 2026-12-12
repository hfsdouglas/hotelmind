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
import { Trash2 } from 'lucide-react'

interface DialogRemoverItemProps {
  nome: string
  isPending: boolean
  onConfirm: () => void
  onClose: () => void
}

export function DialogRemoverItem({
  nome,
  isPending,
  onConfirm,
  onClose,
}: DialogRemoverItemProps) {
  return (
    <AlertDialog open onOpenChange={open => !open && !isPending && onClose()}>
      <AlertDialogContent className="max-w-lg gap-4 p-4 shadow-lg">
        <AlertDialogHeader className="gap-1 space-y-0">
          <AlertDialogTitle className="text-headline-md">
            Remover item
          </AlertDialogTitle>
          <AlertDialogDescription className="text-body-md">
            O item &quot;{nome}&quot; será removido desta comanda.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="items-center justify-end gap-3 sm:space-x-0">
          <AlertDialogCancel
            disabled={isPending}
            className="mt-0 border-border bg-card"
          >
            Cancelar
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="gap-2"
            disabled={isPending}
            onClick={onConfirm}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {isPending ? 'Removendo...' : 'Remover item'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
