import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import preset, { withOpacity } from '../../tailwind.preset'

const css = readFileSync(resolve(__dirname, 'tokens.css'), 'utf8')

function block(selector: string) {
  const start = css.indexOf(`${selector} {`)
  return css.slice(start, css.indexOf('\n}', start))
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

  it('uses solid surfaces (white cards in light, neutral gray cards in dark)', () => {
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
    [':root', '#fafafa'],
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

describe('page, surface and input tokens (visual refresh)', () => {
  const light = block(':root')
  const dark = block('.dark')

  const light_values = {
    '--background': '#fafafa',
    '--secondary': '#f0f0f0',
    '--muted': '#f3f3f3',
    '--muted-foreground': '#595959',
    '--accent': '#ececec',
    '--border': '#e0e0e0',
    '--input': '#7a7a7a',
    '--input-background': '#f0f0f0',
    '--input-hover': '#595959',
    '--surface-inset': '#f5f5f5',
    '--surface-inset-border': '#e5e5e5',
    '--primary-text': '#00468c',
    '--table-header': '#d8e6f9',
    '--table-header-foreground': '#003167',
    '--table-row-hover': '#edf2f7',
  }
  const dark_values = {
    '--background': '#111111',
    '--card': '#1c1c1c',
    '--popover': '#262626',
    '--secondary': '#2a2a2a',
    '--muted': '#242424',
    '--muted-foreground': '#a3a3a3',
    '--accent': '#2e2e2e',
    '--border': '#333333',
    '--input': '#737373',
    '--input-background': '#262626',
    '--input-hover': '#a3a3a3',
    '--surface-inset': '#242424',
    '--surface-inset-border': '#333333',
    '--primary-text': '#6db0f4',
    '--table-header': '#1c2d41',
    '--table-header-foreground': '#b9d3f5',
    '--table-row-hover': '#1c252f',
  }

  it.each(Object.entries(light_values))('light %s is %s', (name, value) => {
    expect(token(':root', name)).toBe(value)
  })

  it.each(Object.entries(dark_values))('dark %s is %s', (name, value) => {
    expect(token('.dark', name)).toBe(value)
  })

  it.each([
    [':root'],
    ['.dark'],
  ])('keeps every surface token achromatic (%s)', selector => {
    for (const name of [
      '--background',
      '--card',
      '--popover',
      '--secondary',
      '--muted',
      '--muted-foreground',
      '--accent',
      '--border',
      '--input',
      '--input-background',
      '--input-hover',
      '--surface-inset',
      '--surface-inset-border',
    ]) {
      expect(token(selector, name), name).toMatch(/^#([0-9a-f]{2})\1\1$/)
    }
  })

  it('keeps muted-foreground readable on muted and background', () => {
    for (const selector of [':root', '.dark']) {
      for (const surface of ['--muted', '--background']) {
        expect(
          contrast(
            token(selector, '--muted-foreground'),
            token(selector, surface)
          )
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('keeps card, popover and foreground unchanged in light', () => {
    expect(token(':root', '--card')).toBe('#ffffff')
    expect(token(':root', '--popover')).toBe('#ffffff')
    expect(token(':root', '--foreground')).toBe('#171717')
  })

  it.each([
    '--input-background',
    '--input-hover',
    '--surface-inset',
    '--surface-inset-border',
  ])('defines %s in both themes', name => {
    expect(light).toContain(`${name}:`)
    expect(dark).toContain(`${name}:`)
  })

  it.each([
    [':root', '--background'],
    [':root', '--card'],
    [':root', '--popover'],
    ['.dark', '--background'],
    ['.dark', '--card'],
    ['.dark', '--popover'],
    [':root', '--input-background'],
    ['.dark', '--input-background'],
  ])('keeps the input border at >=3:1 against %s %s', (selector, surface) => {
    expect(
      contrast(token(selector, '--input'), token(selector, surface))
    ).toBeGreaterThanOrEqual(3)
  })

  it.each([
    [':root'],
    ['.dark'],
  ])('keeps the hovered input border at >=3:1 against the input background (%s)', selector => {
    expect(
      contrast(
        token(selector, '--input-hover'),
        token(selector, '--input-background')
      )
    ).toBeGreaterThanOrEqual(3)
  })

  it.each([
    [':root', '--primary-text', '--background', 4.5],
    [':root', '--primary-text', '--card', 4.5],
    ['.dark', '--primary-text', '--background', 4.5],
    ['.dark', '--primary-text', '--card', 4.5],
    [':root', '--table-header-foreground', '--table-header', 4.5],
    ['.dark', '--table-header-foreground', '--table-header', 4.5],
    [':root', '--primary-foreground', '--primary', 4.5],
    ['.dark', '--primary-foreground', '--primary', 4.5],
    [':root', '--foreground', '--table-row-hover', 4.5],
    ['.dark', '--foreground', '--table-row-hover', 4.5],
  ])('keeps %s %s readable on %s (>=%s:1)', (selector, fg, bg, min) => {
    expect(
      contrast(token(selector, fg), token(selector, bg))
    ).toBeGreaterThanOrEqual(min)
  })

  it('exposes primary text and table colors in the preset', () => {
    const colors = preset.theme?.extend?.colors as unknown as {
      primary: { text: string }
      table: {
        header: { DEFAULT: string; foreground: string }
        'row-hover': string
      }
    }
    expect(colors.primary.text).toBe(withOpacity('--primary-text'))
    expect(colors.table.header.DEFAULT).toBe(withOpacity('--table-header'))
    expect(colors.table.header.foreground).toBe(
      withOpacity('--table-header-foreground')
    )
    expect(colors.table['row-hover']).toBe(withOpacity('--table-row-hover'))
  })

  it('exposes the new colors in the preset through withOpacity', () => {
    const colors = preset.theme?.extend?.colors as Record<string, unknown>
    expect(colors['input-background']).toBe(withOpacity('--input-background'))
    expect(colors['input-hover']).toBe(withOpacity('--input-hover'))
    expect(colors['surface-inset']).toBe(withOpacity('--surface-inset'))
    expect(colors['surface-inset-border']).toBe(
      withOpacity('--surface-inset-border')
    )
  })

  it('defines hex-only box shadows including card, sm, DEFAULT, md and lg', () => {
    const shadows = preset.theme?.extend?.boxShadow as Record<string, string>
    for (const key of [
      'sidebar-panel',
      'sidebar-active',
      'card',
      'sm',
      'DEFAULT',
      'md',
      'lg',
    ]) {
      expect(shadows[key], key).toBeTypeOf('string')
    }
    for (const value of Object.values(shadows)) {
      expect(value).not.toMatch(/rgba?\(|hsl|oklch/)
      expect(value).toMatch(/#[0-9a-fA-F]{6,8}/)
    }
    for (const key of ['card', 'sm', 'DEFAULT', 'md', 'lg']) {
      expect(shadows[key].toLowerCase()).toContain('#000000')
    }
  })
})

describe('data table color standard', () => {
  const light = block(':root')
  const dark = block('.dark')
  const names = [
    '--table-border',
    '--table-row-selected',
    '--table-row-selected-hover',
    '--table-focus-ring',
  ]
  const light_values = {
    '--table-border': '#e0e0e0',
    '--table-row-selected': '#e1ebf8',
    '--table-row-selected-hover': '#d6e5f7',
    '--table-focus-ring': '#00468c',
  }
  const dark_values = {
    '--table-border': '#333333',
    '--table-row-selected': '#1c3150',
    '--table-row-selected-hover': '#1e3658',
    '--table-focus-ring': '#6db0f4',
  }
  const themes = [[':root'], ['.dark']]

  it.each(names)('defines %s in both themes', name => {
    expect(light).toContain(`${name}:`)
    expect(dark).toContain(`${name}:`)
  })

  it.each(Object.entries(light_values))('light %s is %s', (name, value) => {
    expect(token(':root', name)).toBe(value)
  })

  it.each(Object.entries(dark_values))('dark %s is %s', (name, value) => {
    expect(token('.dark', name)).toBe(value)
  })

  it.each(
    themes
  )('keeps text readable on every table row state (%s)', selector => {
    const pairs = [
      ['--muted-foreground', '--card'],
      ['--muted-foreground', '--table-row-hover'],
      ['--muted-foreground', '--table-row-selected'],
      ['--muted-foreground', '--table-row-selected-hover'],
      ['--foreground', '--table-row-selected'],
      ['--foreground', '--table-row-selected-hover'],
      ['--primary-text', '--table-row-selected-hover'],
      ['--table-header-foreground', '--table-header'],
    ]
    for (const [fg, bg] of pairs) {
      expect(
        contrast(token(selector, fg), token(selector, bg)),
        `${fg} on ${bg}`
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(
    themes
  )('keeps the focus ring at >=3:1 on table surfaces (%s)', selector => {
    for (const bg of [
      '--card',
      '--table-header',
      '--table-row-hover',
      '--table-row-selected-hover',
    ]) {
      expect(
        contrast(token(selector, '--table-focus-ring'), token(selector, bg)),
        bg
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(
    themes
  )('keeps selected, hover and selected-hover distinguishable (%s)', selector => {
    const selected = token(selector, '--table-row-selected')
    expect(
      contrast(selected, token(selector, '--table-row-hover'))
    ).toBeGreaterThanOrEqual(1.05)
    expect(
      contrast(token(selector, '--table-row-selected-hover'), selected)
    ).toBeGreaterThanOrEqual(1.03)
  })

  it('exposes the table tokens in the preset through withOpacity', () => {
    const colors = preset.theme?.extend?.colors as unknown as {
      table: Record<string, string | { DEFAULT: string; hover: string }>
    }
    const selected = colors.table['row-selected'] as {
      DEFAULT: string
      hover: string
    }
    expect(colors.table.border).toBe(withOpacity('--table-border'))
    expect(selected.DEFAULT).toBe(withOpacity('--table-row-selected'))
    expect(selected.hover).toBe(withOpacity('--table-row-selected-hover'))
    expect(colors.table['focus-ring']).toBe(withOpacity('--table-focus-ring'))
  })
})
