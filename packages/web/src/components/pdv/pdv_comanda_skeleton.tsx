import { Skeleton } from '@hotelmind/ui'

const LINHAS = [
  ['w-44', 'w-20'],
  ['w-36', 'w-16'],
  ['w-52', 'w-20'],
  ['w-40', 'w-24'],
]

/** Loading placeholder of the comanda screen (menu, items and account). */
export function PdvComandaSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando comanda"
      className="flex min-h-0 flex-1 gap-4"
    >
      <div className="flex w-[320px] min-[1360px]:w-[360px] shrink-0 flex-col gap-2 rounded-md border border-border/70 bg-card p-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[68px]" />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <Skeleton className="h-36" />
        <div className="divide-y divide-border rounded-md border border-border bg-card">
          {LINHAS.map(([a, b]) => (
            <div
              key={a}
              className="flex h-14 items-center justify-between gap-3 px-4"
            >
              <Skeleton className={`h-4 ${a} rounded-sm`} />
              <Skeleton className={`h-4 ${b} rounded-sm`} />
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="w-[320px] min-[1360px]:w-[360px] shrink-0" />
    </div>
  )
}
