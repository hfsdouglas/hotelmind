import type { DiningTableInput } from '@hotelmind/contracts'
import { cn } from '@hotelmind/ui'
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'
import { canPlace, footprint, moveTable } from './station_map_geometry'

export interface StationMapGridProps {
  columns: number
  rows: number
  tables: DiningTableInput[]
  selectedIndex: number | null
  onSelect: (index: number) => void
  onChange: (tables: DiningTableInput[]) => void
}

interface DragState {
  index: number
  pointer_id: number
  start_x: number
  start_y: number
  cell_width: number
  cell_height: number
  dx: number
  dy: number
}

interface DragOffset {
  index: number
  dx: number
  dy: number
}

const ARROW_DELTAS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/**
 * Top-down 2D map of a station (RF10): each table is a button placed on the
 * grid, dragged with the pointer (snapped to cells) or moved with the arrow
 * keys. Invalid moves (outside the map or over another table) are ignored.
 */
export function StationMapGrid({
  columns,
  rows,
  tables,
  selectedIndex,
  onSelect,
  onChange,
}: StationMapGridProps) {
  const grid_ref = useRef<HTMLDivElement>(null)
  const drag_ref = useRef<DragState | null>(null)
  const [offset, set_offset] = useState<DragOffset | null>(null)

  function move(index: number, dx: number, dy: number) {
    const next = moveTable(tables, index, dx, dy, columns, rows)
    if (next !== tables) onChange(next)
  }

  function on_key_down(index: number, event: KeyboardEvent) {
    const delta = ARROW_DELTAS[event.key]
    if (!delta) return
    event.preventDefault()
    onSelect(index)
    move(index, delta[0], delta[1])
  }

  function on_pointer_down(index: number, event: PointerEvent) {
    if (event.button !== 0) return
    const rect = grid_ref.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    drag_ref.current = {
      index,
      pointer_id: event.pointerId,
      start_x: event.clientX,
      start_y: event.clientY,
      cell_width: rect.width / columns,
      cell_height: rect.height / rows,
      dx: 0,
      dy: 0,
    }
    onSelect(index)
  }

  function on_pointer_move(event: PointerEvent) {
    const drag = drag_ref.current
    if (!drag || drag.pointer_id !== event.pointerId) return
    const dx = Math.round((event.clientX - drag.start_x) / drag.cell_width)
    const dy = Math.round((event.clientY - drag.start_y) / drag.cell_height)
    if (drag.dx !== dx || drag.dy !== dy) {
      drag.dx = dx
      drag.dy = dy
      set_offset({ index: drag.index, dx, dy })
    }
  }

  function end_drag(event: PointerEvent, commit: boolean) {
    const drag = drag_ref.current
    if (!drag || drag.pointer_id !== event.pointerId) return
    drag_ref.current = null
    set_offset(null)
    if (commit) move(drag.index, drag.dx, drag.dy)
  }

  return (
    <div
      ref={grid_ref}
      className="relative w-full select-none overflow-hidden rounded-md border border-border bg-muted/30"
      style={{
        aspectRatio: `${columns} / ${rows}`,
        backgroundImage:
          'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
        backgroundSize: `${100 / columns}% ${100 / rows}%`,
      }}
    >
      {tables.map((table, index) => {
        const rotacao = table.rotacao ?? 0
        const { width, height } = footprint(table.formato, rotacao)
        const dragging = offset?.index === index ? offset : null
        const x = table.posicao_x + (dragging?.dx ?? 0)
        const y = table.posicao_y + (dragging?.dy ?? 0)
        const invalid =
          dragging !== null &&
          !canPlace(
            { ...table, posicao_x: x, posicao_y: y },
            tables.filter((_, i) => i !== index),
            columns,
            rows
          )
        const selected = selectedIndex === index

        return (
          <button
            // Tables are identified by their position in the list.
            key={index}
            type="button"
            aria-label={`Mesa ${table.identificacao}, ${table.lugares} lugares, coluna ${table.posicao_x + 1}, linha ${table.posicao_y + 1}`}
            aria-pressed={selected}
            onClick={() => onSelect(index)}
            onKeyDown={event => on_key_down(index, event)}
            onPointerDown={event => on_pointer_down(index, event)}
            onPointerMove={on_pointer_move}
            onPointerUp={event => end_drag(event, true)}
            onPointerCancel={event => end_drag(event, false)}
            className={cn(
              'absolute flex touch-none cursor-grab flex-col items-center justify-center overflow-hidden border-2 p-0 text-xs font-semibold leading-tight transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              table.formato === 'REDONDA' ? 'rounded-full' : 'rounded-md',
              selected
                ? 'border-primary bg-primary text-primary-foreground shadow-lg'
                : 'border-primary/40 bg-card text-card-foreground shadow-sm',
              dragging && 'z-10 cursor-grabbing opacity-80',
              invalid && 'border-destructive bg-destructive/20'
            )}
            style={{
              left: `${(x / columns) * 100}%`,
              top: `${(y / rows) * 100}%`,
              width: `${(width / columns) * 100}%`,
              height: `${(height / rows) * 100}%`,
            }}
          >
            <span aria-hidden="true" className="truncate px-1">
              {table.identificacao}
            </span>
            <span
              aria-hidden="true"
              className="text-[10px] font-normal opacity-80"
            >
              {table.lugares} lug.
            </span>
          </button>
        )
      })}
    </div>
  )
}
