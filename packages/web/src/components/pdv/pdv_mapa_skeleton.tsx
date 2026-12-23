import { Skeleton } from '@hotelmind/ui'

/** Loading placeholder of the table map (square cards). */
export function PdvMapaSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando mapa de mesas"
      className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 rounded-md border border-border bg-surface-inset p-3"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <Skeleton key={i} className="h-36" />
      ))}
    </div>
  )
}
