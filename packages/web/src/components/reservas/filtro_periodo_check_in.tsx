import { DatePicker, Label } from '@hotelmind/ui'
import { useState } from 'react'
import type { CampoPeriodo } from '@/lib/periodo_check_in'

interface FiltroPeriodoCheckInProps {
  check_in_de?: string
  check_in_ate?: string
  onChange: (campo: CampoPeriodo, valor: string) => void
}

export function FiltroPeriodoCheckIn({
  check_in_de,
  check_in_ate,
  onChange,
}: FiltroPeriodoCheckInProps) {
  const [chaves, setChaves] = useState({ de: 0, ate: 0 })
  const ressincronizar = (campo: 'de' | 'ate') => (e: React.FocusEvent) => {
    const grupo = e.currentTarget
    const destino = e.relatedTarget as Node | null
    // Blur bubbled from the portaled calendar popover: not leaving the field.
    if (!grupo.contains(e.target as Node)) return
    // Focus moving inside the group or into the calendar popover: keep mounted.
    if (grupo.contains(destino)) return
    if ((destino as Element | null)?.closest?.('[role="dialog"]')) return
    if (grupo.querySelector('input')?.value === '') {
      setChaves(c => ({ ...c, [campo]: c[campo] + 1 }))
    }
  }
  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: blur bubbles from the inner input; wrapper only resyncs the value */}
      <div className="relative" onBlur={ressincronizar('de')}>
        <Label
          htmlFor="filtro-check-in-de"
          className="absolute -top-4 left-0 text-xs text-muted-foreground"
        >
          Check-in de
        </Label>
        <DatePicker
          key={chaves.de}
          id="filtro-check-in-de"
          className="w-36"
          value={check_in_de ?? ''}
          onChange={v => onChange('check_in_de', v)}
        />
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: blur bubbles from the inner input; wrapper only resyncs the value */}
      <div className="relative" onBlur={ressincronizar('ate')}>
        <Label
          htmlFor="filtro-check-in-ate"
          className="absolute -top-4 left-0 text-xs text-muted-foreground"
        >
          Check-in até
        </Label>
        <DatePicker
          key={chaves.ate}
          id="filtro-check-in-ate"
          className="w-36"
          value={check_in_ate ?? ''}
          onChange={v => onChange('check_in_ate', v)}
        />
      </div>
    </>
  )
}
