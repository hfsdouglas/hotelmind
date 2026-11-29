import type { DiningTableInput } from '@hotelmind/contracts'
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@hotelmind/ui'
import { Pencil, Plus, RotateCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  DiningTableDialog,
  type DiningTableDialogValues,
} from './dining_table_dialog'
import { StationMap3DView, table_key } from './station_map_3d_view'
import { canPlace, findFreeSpot, rotateTable } from './station_map_geometry'
import { StationMapGrid } from './station_map_grid'

export interface StationMapEditorProps {
  value: DiningTableInput[]
  onChange: (tables: DiningTableInput[]) => void
  columns: number
  rows: number
}

type DialogState = { mode: 'add' } | { mode: 'edit'; index: number } | null

const NO_FREE_AREA_MESSAGE =
  'Não há área livre no mapa para uma nova mesa. Mova ou remova mesas, ou aumente o mapa.'

/**
 * Controlled editor of the station tables (RF10, RF11): 2D map to add,
 * select, drag/move, rotate, edit and remove tables, and a read-only 3D tab.
 */
export function StationMapEditor({
  value,
  onChange,
  columns,
  rows,
}: StationMapEditorProps) {
  const [tab, set_tab] = useState('2d')
  const [selected, set_selected] = useState<number | null>(null)
  const [dialog, set_dialog] = useState<DialogState>(null)

  const selected_index =
    selected !== null && selected >= 0 && selected < value.length
      ? selected
      : null
  const selected_table =
    selected_index !== null ? value[selected_index] : undefined

  function open_add() {
    if (!findFreeSpot('QUADRADA', 0, value, columns, rows)) {
      toast.warning(NO_FREE_AREA_MESSAGE)
      return
    }
    set_dialog({ mode: 'add' })
  }

  function add(values: DiningTableDialogValues) {
    const spot = findFreeSpot(values.formato, 0, value, columns, rows)
    if (!spot) {
      toast.warning(NO_FREE_AREA_MESSAGE)
      return
    }
    set_dialog(null)
    onChange([...value, { ...values, ...spot, rotacao: 0 }])
    set_selected(value.length)
  }

  function edit(index: number, values: DiningTableDialogValues) {
    const next = { ...value[index], ...values }
    const others = value.filter((_, i) => i !== index)
    if (!canPlace(next, others, columns, rows)) {
      toast.error('A mesa não cabe nesta posição com o novo formato.')
      return
    }
    set_dialog(null)
    onChange(value.map((table, i) => (i === index ? next : table)))
  }

  function rotate() {
    if (selected_index === null) return
    const next = rotateTable(value, selected_index, columns, rows)
    if (next === value) {
      toast.warning('Não há espaço para girar esta mesa.')
      return
    }
    onChange(next)
  }

  function remove() {
    if (selected_index === null) return
    onChange(value.filter((_, i) => i !== selected_index))
    set_selected(null)
  }

  function used_identifications(except?: number) {
    return value.filter((_, i) => i !== except).map(t => t.identificacao)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={open_add}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Adicionar mesa
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={selected_index === null}
          onClick={() =>
            selected_index !== null &&
            set_dialog({ mode: 'edit', index: selected_index })
          }
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Editar mesa
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={selected_index === null}
          onClick={rotate}
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          Girar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={selected_index === null}
          onClick={remove}
        >
          <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
          Remover
        </Button>
        <p className="ml-auto text-xs text-muted-foreground">
          {value.length} mesa(s) · arraste ou use as setas do teclado para mover
        </p>
      </div>

      <Tabs value={tab} onValueChange={set_tab}>
        <TabsList className="w-auto">
          <TabsTrigger value="2d">2D</TabsTrigger>
          <TabsTrigger value="3d">3D</TabsTrigger>
        </TabsList>
        <TabsContent value="2d" forceMount={false}>
          <StationMapGrid
            columns={columns}
            rows={rows}
            tables={value}
            selectedIndex={selected_index}
            onSelect={set_selected}
            onChange={onChange}
          />
        </TabsContent>
        <TabsContent value="3d" forceMount={false}>
          <StationMap3DView
            columns={columns}
            rows={rows}
            tables={value}
            selectedId={
              selected_table && selected_index !== null
                ? table_key(selected_table, selected_index)
                : undefined
            }
            onSelectTable={key =>
              set_selected(
                value.findIndex((table, i) => table_key(table, i) === key)
              )
            }
          />
        </TabsContent>
      </Tabs>

      {dialog?.mode === 'add' && (
        <DiningTableDialog
          usedIdentifications={used_identifications()}
          onSubmit={add}
          onClose={() => set_dialog(null)}
        />
      )}
      {dialog?.mode === 'edit' && value[dialog.index] && (
        <DiningTableDialog
          table={{
            identificacao: value[dialog.index].identificacao,
            lugares: value[dialog.index].lugares,
            formato: value[dialog.index].formato,
          }}
          usedIdentifications={used_identifications(dialog.index)}
          onSubmit={values => edit(dialog.index, values)}
          onClose={() => set_dialog(null)}
        />
      )}
    </div>
  )
}
