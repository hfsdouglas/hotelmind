import { LayoutDashboard, Store } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import type { RotaMenu } from '@/types/auth'
import {
  buildNavigation,
  filterNavigation,
  ICON_MAP,
  type NavEntry,
  normalizeSearchTerm,
} from './sidebar_navigation'

function rota(partial: Partial<RotaMenu> & Pick<RotaMenu, 'modulo'>): RotaMenu {
  return {
    id: `id-${partial.recurso ?? partial.modulo}`,
    recurso: 'Recurso',
    rota: '/x',
    icone: 'LayoutDashboard',
    ordem: 1,
    ...partial,
  }
}

const rotas: RotaMenu[] = [
  rota({
    modulo: 'Configurações',
    recurso: 'Hotel',
    rota: '/configuracoes/hotel',
    ordem: 4,
  }),
  rota({ modulo: 'Geral', recurso: 'Dashboard', rota: '/', ordem: 1 }),
  rota({
    modulo: 'Reservas',
    recurso: 'Calendário',
    rota: '/reservas/calendario',
    ordem: 2,
  }),
  rota({
    modulo: 'Reservas',
    recurso: 'Orçamentos',
    rota: '/reservas/orcamentos',
    ordem: 3,
  }),
]

describe('buildNavigation', () => {
  it('sorts by ordem and groups by module in first-seen order', () => {
    const nav = buildNavigation(rotas)

    expect(nav.map(e => e.module)).toEqual([
      'Geral',
      'Reservas',
      'Configurações',
    ])
    expect(nav[1].resources?.map(r => r.label)).toEqual([
      'Calendário',
      'Orçamentos',
    ])
  })

  it('falls back to LayoutDashboard for unknown or missing icons', () => {
    const nav = buildNavigation([
      rota({ modulo: 'A', rota: '/a', ordem: 1, icone: 'Inexistente' }),
      rota({ modulo: 'B', rota: '/b', ordem: 2, icone: undefined }),
    ])

    expect(nav[0].icon).toBe(LayoutDashboard)
    expect(nav[1].icon).toBe(LayoutDashboard)
  })

  it('resolves the Store icon of the Estações menu item (CA11)', () => {
    const nav = buildNavigation([
      rota({
        modulo: 'Configurações',
        recurso: 'Estações',
        rota: '/configuracoes/estacoes',
        icone: 'Store',
        ordem: 44,
      }),
    ])

    expect(ICON_MAP.Store).toBe(Store)
    expect(nav[0].icon).toBe(Store)
    expect(nav[0].resources).toEqual([
      { label: 'Estações', href: '/configuracoes/estacoes' },
    ])
  })

  it('turns a module with a single "/" resource into a direct link with matchLabels', () => {
    const geral = buildNavigation(rotas)[0]

    expect(geral.href).toBe('/')
    expect(geral.resources).toBeUndefined()
    expect(geral.matchLabels).toEqual(['Dashboard'])
  })

  it('gives empty matchLabels to regular entries', () => {
    const nav = buildNavigation(rotas)

    expect(nav[1].matchLabels).toEqual([])
    expect(nav[2].matchLabels).toEqual([])
  })
})

describe('normalizeSearchTerm', () => {
  it('removes accents, lowercases and trims', () => {
    expect(normalizeSearchTerm('  ORÇAMENTO ')).toBe('orcamento')
  })

  it('returns empty string for whitespace only', () => {
    expect(normalizeSearchTerm('   ')).toBe('')
  })
})

describe('filterNavigation', () => {
  const entries: NavEntry[] = buildNavigation(rotas)

  it('returns the input unchanged for blank or whitespace queries', () => {
    expect(filterNavigation(entries, '')).toBe(entries)
    expect(filterNavigation(entries, '   ')).toBe(entries)
  })

  it('keeps all resources when the module label matches', () => {
    const result = filterNavigation(entries, 'reser')

    expect(result.map(e => e.module)).toEqual(['Reservas'])
    expect(result[0].resources?.map(r => r.label)).toEqual([
      'Calendário',
      'Orçamentos',
    ])
  })

  it('keeps only matching resources on a resource-only match', () => {
    const result = filterNavigation(entries, 'calend')

    expect(result.map(e => e.module)).toEqual(['Reservas'])
    expect(result[0].resources?.map(r => r.label)).toEqual(['Calendário'])
  })

  it('ignores case and accents on both sides', () => {
    expect(
      filterNavigation(entries, 'CONFIGURACOES').map(e => e.module)
    ).toEqual(['Configurações'])
    expect(
      filterNavigation(entries, 'orcamento')[0].resources?.map(r => r.label)
    ).toEqual(['Orçamentos'])
  })

  it('matches a direct link by module label and by matchLabels', () => {
    expect(filterNavigation(entries, 'dash').map(e => e.module)).toEqual([
      'Geral',
    ])
    expect(filterNavigation(entries, 'geral').map(e => e.module)).toEqual([
      'Geral',
    ])
  })

  it('drops non-matching entries and preserves input order', () => {
    const result = filterNavigation(entries, 'o')

    const order = entries.map(e => e.module)
    const indexes = result.map(e => order.indexOf(e.module))
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b))
    expect(filterNavigation(entries, 'zzz')).toEqual([])
  })

  it.each(['(', '*', '.'])('treats %s literally without throwing', term => {
    expect(() => filterNavigation(entries, term)).not.toThrow()
    expect(filterNavigation(entries, term)).toEqual([])
  })

  it('never adds entries or resources that are not in the input', () => {
    for (const term of ['a', 're', 'hotel', 'o']) {
      const result = filterNavigation(entries, term)
      for (const entry of result) {
        const original = entries.find(e => e.module === entry.module)
        expect(original).toBeDefined()
        for (const r of entry.resources ?? []) {
          expect(original?.resources?.map(x => x.href)).toContain(r.href)
        }
      }
    }
  })
})
