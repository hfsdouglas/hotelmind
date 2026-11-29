import {
  BedDouble,
  Calculator,
  CalendarDays,
  CalendarRange,
  Contact,
  Handshake,
  LayoutDashboard,
  Settings,
  Shield,
  Store,
  Users,
} from 'lucide-react'
import type { ElementType } from 'react'
import type { RotaMenu } from '@/types/auth'

export type NavResource = { label: string; href: string }
export type NavEntry = {
  module: string
  icon: ElementType
  href?: string
  resources?: NavResource[]
  matchLabels: string[]
}

export const ICON_MAP: Record<string, ElementType> = {
  LayoutDashboard,
  CalendarDays,
  CalendarRange,
  BedDouble,
  Users,
  Shield,
  Calculator,
  Handshake,
  Contact,
  Settings,
  Store,
}

export function buildNavigation(rotas: RotaMenu[]): NavEntry[] {
  const sorted = [...rotas].sort((a, b) => a.ordem - b.ordem)
  const moduleMap = new Map<string, NavEntry>()

  for (const rota of sorted) {
    const icon =
      (rota.icone ? ICON_MAP[rota.icone] : undefined) ?? LayoutDashboard

    let entry = moduleMap.get(rota.modulo)
    if (!entry) {
      entry = { module: rota.modulo, icon, resources: [], matchLabels: [] }
      moduleMap.set(rota.modulo, entry)
    }
    entry.resources = entry.resources ?? []
    entry.resources.push({ label: rota.recurso, href: rota.rota })
  }

  return Array.from(moduleMap.values()).map(e => {
    if (e.resources?.length === 1 && e.resources[0].href === '/') {
      return {
        module: e.module,
        icon: e.icon,
        href: e.resources[0].href,
        matchLabels: [e.resources[0].label],
      }
    }
    return e
  })
}

export function normalizeSearchTerm(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export function filterNavigation(
  entries: NavEntry[],
  query: string
): NavEntry[] {
  const term = normalizeSearchTerm(query)
  if (term === '') return entries

  const matches = (label: string) => normalizeSearchTerm(label).includes(term)

  const result: NavEntry[] = []
  for (const entry of entries) {
    if (matches(entry.module) || entry.matchLabels.some(matches)) {
      result.push(entry)
      continue
    }
    if (entry.resources) {
      const resources = entry.resources.filter(r => matches(r.label))
      if (resources.length > 0) result.push({ ...entry, resources })
    }
  }
  return result
}
