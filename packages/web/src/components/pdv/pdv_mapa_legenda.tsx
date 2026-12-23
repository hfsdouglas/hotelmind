interface PdvMapaLegendaProps {
  legenda: string
  /** The 3D caption is body-md; the 2D one is body-sm and hidden on mobile. */
  grande?: boolean
}

export function PdvMapaLegenda({ legenda, grande }: PdvMapaLegendaProps) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 rounded-sm border border-border bg-card"
          />
          <span className="text-body-sm text-muted-foreground">Livre</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 rounded-sm border border-status-occupied-border bg-status-occupied/10"
          />
          <span className="text-body-sm text-muted-foreground">Ocupada</span>
        </div>
      </div>
      <span
        className={
          grande
            ? 'text-body-md text-muted-foreground'
            : 'hidden text-body-sm text-muted-foreground sm:inline'
        }
      >
        {legenda}
      </span>
    </div>
  )
}
