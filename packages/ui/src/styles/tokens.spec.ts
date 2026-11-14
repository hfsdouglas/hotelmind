import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import preset, { withOpacity } from '../../tailwind.preset'

const css = readFileSync(resolve(__dirname, 'tokens.css'), 'utf8')

function block(selector: string) {
  const start = css.indexOf(`${selector} {`)
  return css.slice(start, css.indexOf('\n  }', start))
}

function used_variables(value: unknown): string[] {
  if (typeof value === 'string') {
    return [...value.matchAll(/var\((--[\w-]+)\)/g)].map(m => m[1])
  }
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(used_variables)
  }
  return []
}

describe('withOpacity', () => {
  it('builds a color-mix expression supporting the alpha placeholder', () => {
    expect(withOpacity('--primary')).toBe(
      'color-mix(in srgb, var(--primary) calc(100% * <alpha-value>), transparent)'
    )
  })
})

describe('tailwind preset', () => {
  it('uses class based dark mode', () => {
    expect(preset.darkMode).toBe('class')
  })

  it('only references css variables defined in tokens.css (light and dark)', () => {
    const vars = [
      ...new Set([
        ...used_variables(preset.theme?.extend?.colors),
        ...used_variables(preset.theme?.extend?.borderRadius),
      ]),
    ]
    const light = block(':root')
    const dark = block('.dark')
    const colors = vars.filter(v => !v.startsWith('--radius'))

    expect(vars.length).toBeGreaterThan(0)
    for (const name of vars) expect(light).toContain(`${name}:`)
    for (const name of colors) expect(dark).toContain(`${name}:`)
  })
})

describe('tokens.css colors', () => {
  const hex = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
  const color_declarations = [
    ...css.matchAll(/^\s*(--(?!radius)[\w-]+):\s*([^;]+);/gm),
  ]

  it('declares tokens', () => {
    expect(color_declarations.length).toBeGreaterThan(60)
  })

  it('writes every color as hexadecimal (#RRGGBB or #RRGGBBAA)', () => {
    const invalid = color_declarations
      .filter(([, , value]) => !hex.test(value.trim()))
      .map(([, name, value]) => `${name}: ${value.trim()}`)

    expect(invalid).toEqual([])
  })
})

describe('neutral palette and sidebar tokens', () => {
  const light = block(':root')
  const dark = block('.dark')

  it('defines an achromatic neutral ramp 50-950 in both themes', () => {
    for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
      expect(light).toMatch(
        new RegExp(`--neutral-${step}: #([0-9a-f]{2})\\1\\1;`)
      )
      expect(dark).toContain(`--neutral-${step}:`)
    }
  })

  it('uses solid, non-bluish surfaces', () => {
    expect(light).toContain('--card: #ffffff;')
    expect(light).toContain('--popover: #ffffff;')
    expect(dark).toContain('--popover: #262626;')
    expect(dark).toContain('--card: #1c1c1c;')
  })

  it('defines the resource sidebar tokens and no brand variant', () => {
    for (const name of [
      '--sidebar-input',
      '--sidebar-resource',
      '--sidebar-resource-foreground',
      '--sidebar-resource-accent',
    ]) {
      expect(light).toContain(`${name}:`)
      expect(dark).toContain(`${name}:`)
    }
    expect(css).not.toContain('data-sidebar-variant')
  })
})

function token(selector: string, name: string) {
  const match = block(selector).match(
    new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`)
  )
  if (!match) throw new Error(`${name} not found in ${selector}`)
  return match[1]
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('brand accents', () => {
  const sidebars = [
    ['light', ':root'],
    ['dark', '.dark'],
  ] as const

  it.each(
    sidebars
  )('keeps the on-primary accent and wordmark legible on the %s sidebar', (_theme, selector) => {
    const sidebar = token(selector, '--sidebar')
    expect(
      contrast(token(selector, '--brand-accent-on-primary'), sidebar)
    ).toBeGreaterThanOrEqual(3)
    expect(
      contrast(token(selector, '--brand-text-on-primary'), sidebar)
    ).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    [':root', '#f0f0f0'],
    ['.dark', '#111111'],
  ])('keeps the default accent visible on the %s page background', (selector, page) => {
    expect(
      contrast(token(selector, '--brand-accent'), page)
    ).toBeGreaterThanOrEqual(3)
  })

  it.each(
    sidebars
  )('keeps the tertiary badge readable (%s)', (_theme, selector) => {
    expect(
      contrast(
        token(selector, '--tertiary'),
        token(selector, '--tertiary-foreground')
      )
    ).toBeGreaterThanOrEqual(4.5)
  })

  it('moves the logo accent away from the teal hue to brass', () => {
    for (const selector of [':root', '.dark']) {
      const hex = token(selector, '--brand-accent-on-primary')
      const [r, g, b] = [1, 3, 5].map(i =>
        Number.parseInt(hex.slice(i, i + 2), 16)
      )
      expect(r).toBeGreaterThan(g)
      expect(g).toBeGreaterThan(b)
    }
  })
})
