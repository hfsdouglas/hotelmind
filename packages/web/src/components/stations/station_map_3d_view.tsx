import type { DiningTableInput } from '@hotelmind/contracts'
import { cn } from '@hotelmind/ui'
import type { CSSProperties } from 'react'
import { footprint } from './station_map_geometry'

/** A table shown in 3D; `id` is optional for tables not saved yet. */
export type StationMap3DTable = DiningTableInput

export interface StationMap3DViewProps {
  columns: number
  rows: number
  tables: StationMap3DTable[]
  /** Id (or index, for unsaved tables) of the highlighted table. */
  selectedId?: string
  /** Makes tables clickable; without it the view is read-only. */
  onSelectTable?: (id: string) => void
  className?: string
}

const TILT_X = 55
const TILT_Z = -35
const TABLE_HEIGHT_PX = 14

/** Id used to select a table: its `id`, or its index while unsaved. */
export function table_key(table: StationMap3DTable, index: number): string {
  return table.id ?? String(index)
}

function placement(
  table: StationMap3DTable,
  columns: number,
  rows: number
): CSSProperties {
  const { width, height } = footprint(table.formato, table.rotacao ?? 0)
  return {
    left: `${(table.posicao_x / columns) * 100}%`,
    top: `${(table.posicao_y / rows) * 100}%`,
    width: `${(width / columns) * 100}%`,
    height: `${(height / rows) * 100}%`,
    transform: `translateZ(${TABLE_HEIGHT_PX}px)`,
    transformStyle: 'preserve-3d',
  }
}

/**
 * Read-only isometric view of a station map built with CSS transforms
 * (RF11). Reusable by the POS: pass `onSelectTable` to make tables clickable.
 */
export function StationMap3DView({
  columns,
  rows,
  tables,
  selectedId,
  onSelectTable,
  className,
}: StationMap3DViewProps) {
  return (
    <section
      aria-label="Mapa da estação em 3D"
      className={cn(
        'flex w-full items-center justify-center overflow-hidden rounded-lg bg-muted/40 py-10',
        className
      )}
      style={{ perspective: '1600px' }}
    >
      <div
        className="relative w-[80%] max-w-3xl rounded-md border border-border bg-background shadow-xl"
        style={{
          aspectRatio: `${columns} / ${rows}`,
          transform: `rotateX(${TILT_X}deg) rotateZ(${TILT_Z}deg)`,
          transformStyle: 'preserve-3d',
          backgroundImage:
            'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
          backgroundSize: `${100 / columns}% ${100 / rows}%`,
        }}
      >
        {tables.map((table, index) => {
          const key = table_key(table, index)
          const selected = selectedId !== undefined && selectedId === key
          const round = table.formato === 'REDONDA'
          const body = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-[8%] bg-primary/70',
                  round ? 'rounded-full' : 'rounded-sm'
                )}
                style={{
                  transform: `translateZ(-${TABLE_HEIGHT_PX}px)`,
                  filter: 'brightness(0.6)',
                }}
              />
              <span
                className={cn(
                  'absolute inset-[8%] flex items-center justify-center border shadow-md',
                  round ? 'rounded-full' : 'rounded-sm',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-primary/40 bg-card text-card-foreground'
                )}
              >
                <span
                  className="whitespace-nowrap text-xs font-semibold"
                  style={{
                    transform: `rotateZ(${-TILT_Z}deg) rotateX(${-TILT_X}deg)`,
                  }}
                >
                  {table.identificacao}
                </span>
              </span>
            </>
          )

          if (!onSelectTable) {
            return (
              <div
                key={key}
                className="absolute"
                style={placement(table, columns, rows)}
              >
                {body}
              </div>
            )
          }

          return (
            <button
              key={key}
              type="button"
              aria-label={`Mesa ${table.identificacao}, ${table.lugares} lugares`}
              aria-pressed={selected}
              onClick={() => onSelectTable(key)}
              className="absolute cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={placement(table, columns, rows)}
            >
              {body}
            </button>
          )
        })}
      </div>
    </section>
  )
}
