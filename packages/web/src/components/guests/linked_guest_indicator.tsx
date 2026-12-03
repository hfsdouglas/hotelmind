import { Button } from '@hotelmind/ui'
import { UserCheck } from 'lucide-react'

export interface LinkedGuestIndicatorProps {
  guest: { id: string; nome_completo: string } | null
  onUnlink: () => void
}

/** "Cadastro vinculado: <nome>" with the "Desvincular" action (RF04). */
export function LinkedGuestIndicator({
  guest,
  onUnlink,
}: LinkedGuestIndicatorProps) {
  if (!guest) return null

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <UserCheck aria-hidden="true" className="h-4 w-4 text-primary" />
      <span>Cadastro vinculado: {guest.nome_completo}</span>
      <Button
        type="button"
        variant="link"
        size="sm"
        className="h-auto p-0"
        onClick={onUnlink}
      >
        Desvincular
      </Button>
    </div>
  )
}
