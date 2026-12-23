import type { Config } from 'tailwindcss'

export function withOpacity(variableName: string) {
  return `color-mix(in srgb, var(${variableName}) calc(100% * <alpha-value>), transparent)`
}

/**
 * Shared Tailwind preset. Apps extend it with their own domain tokens
 * (status, charts, range selection) in their own tailwind.config.ts.
 */
export default {
  darkMode: 'class',
  content: [],
  theme: {
    extend: {
      colors: {
        table: {
          header: {
            DEFAULT: withOpacity('--table-header'),
            foreground: withOpacity('--table-header-foreground'),
          },
          'row-hover': withOpacity('--table-row-hover'),
          border: withOpacity('--table-border'),
          'row-selected': {
            DEFAULT: withOpacity('--table-row-selected'),
            hover: withOpacity('--table-row-selected-hover'),
          },
          'focus-ring': withOpacity('--table-focus-ring'),
        },
        border: withOpacity('--border'),
        input: withOpacity('--input'),
        ring: withOpacity('--ring'),
        'input-background': withOpacity('--input-background'),
        'input-background-hover': withOpacity('--input-background-hover'),
        'input-hover': withOpacity('--input-hover'),
        'surface-tile': withOpacity('--surface-tile'),
        'surface-inset': withOpacity('--surface-inset'),
        'surface-inset-border': withOpacity('--surface-inset-border'),
        background: withOpacity('--background'),
        foreground: withOpacity('--foreground'),
        neutral: Object.fromEntries(
          [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map(step => [
            step,
            withOpacity(`--neutral-${step}`),
          ])
        ),
        primary: {
          DEFAULT: withOpacity('--primary'),
          foreground: withOpacity('--primary-foreground'),
          deep: withOpacity('--primary-deep'),
          deeper: withOpacity('--primary-deeper'),
          darkest: withOpacity('--primary-darkest'),
          shadow: withOpacity('--primary-shadow'),
          void: withOpacity('--primary-void'),
          text: withOpacity('--primary-text'),
        },
        secondary: {
          DEFAULT: withOpacity('--secondary'),
          foreground: withOpacity('--secondary-foreground'),
        },
        tertiary: {
          DEFAULT: withOpacity('--tertiary'),
          foreground: withOpacity('--tertiary-foreground'),
        },
        destructive: {
          DEFAULT: withOpacity('--destructive'),
          foreground: withOpacity('--destructive-foreground'),
        },
        success: {
          DEFAULT: withOpacity('--success'),
          foreground: withOpacity('--success-foreground'),
        },
        warning: {
          DEFAULT: withOpacity('--warning'),
          foreground: withOpacity('--warning-foreground'),
        },
        info: {
          DEFAULT: withOpacity('--info'),
          foreground: withOpacity('--info-foreground'),
        },
        muted: {
          DEFAULT: withOpacity('--muted'),
          foreground: withOpacity('--muted-foreground'),
        },
        accent: {
          DEFAULT: withOpacity('--accent'),
          foreground: withOpacity('--accent-foreground'),
        },
        card: {
          DEFAULT: withOpacity('--card'),
          foreground: withOpacity('--card-foreground'),
        },
        popover: {
          DEFAULT: withOpacity('--popover'),
          foreground: withOpacity('--popover-foreground'),
        },
        sidebar: {
          DEFAULT: withOpacity('--sidebar'),
          foreground: withOpacity('--sidebar-foreground'),
          'muted-foreground': withOpacity('--sidebar-muted-foreground'),
          border: withOpacity('--sidebar-border'),
          input: withOpacity('--sidebar-input'),
          resource: {
            DEFAULT: withOpacity('--sidebar-resource'),
            foreground: withOpacity('--sidebar-resource-foreground'),
            accent: withOpacity('--sidebar-resource-accent'),
          },
          primary: {
            DEFAULT: withOpacity('--sidebar-primary'),
            foreground: withOpacity('--sidebar-primary-foreground'),
          },
          accent: {
            DEFAULT: withOpacity('--sidebar-accent'),
            foreground: withOpacity('--sidebar-accent-foreground'),
          },
        },
        overlay: {
          DEFAULT: withOpacity('--overlay'),
          strong: withOpacity('--overlay-strong'),
        },
        brand: {
          mark: withOpacity('--brand-mark'),
          stroke: withOpacity('--brand-stroke'),
          accent: withOpacity('--brand-accent'),
          'wordmark-accent': withOpacity('--brand-wordmark-accent'),
          'mark-on-primary': withOpacity('--brand-mark-on-primary'),
          'stroke-on-primary': withOpacity('--brand-stroke-on-primary'),
          'accent-on-primary': withOpacity('--brand-accent-on-primary'),
          'text-on-primary': withOpacity('--brand-text-on-primary'),
        },
      },
      fontSize: {
        'display-total': [
          '20px',
          { lineHeight: '28px', letterSpacing: '-0.02em', fontWeight: '600' },
        ],
        'headline-lg': [
          '18px',
          { lineHeight: '26px', letterSpacing: '-0.02em', fontWeight: '600' },
        ],
        'headline-md': [
          '14px',
          { lineHeight: '20px', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'title-sm': [
          '13px',
          { lineHeight: '18px', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'body-md': [
          '13px',
          { lineHeight: '18px', letterSpacing: '0px', fontWeight: '400' },
        ],
        'body-sm': [
          '12px',
          { lineHeight: '16px', letterSpacing: '0px', fontWeight: '400' },
        ],
        'label-lg': [
          '13px',
          { lineHeight: '18px', letterSpacing: '0px', fontWeight: '500' },
        ],
        'label-sm': [
          '12px',
          { lineHeight: '16px', letterSpacing: '0px', fontWeight: '500' },
        ],
        'label-xs': [
          '10px',
          { lineHeight: '14px', letterSpacing: '0.01em', fontWeight: '500' },
        ],
        'mono-md': [
          '13px',
          { lineHeight: '18px', letterSpacing: '0px', fontWeight: '500' },
        ],
        'mono-sm': [
          '12px',
          { lineHeight: '16px', letterSpacing: '0px', fontWeight: '500' },
        ],
      },
      boxShadow: {
        'sidebar-panel': '0 1px 2px #00000014, 0 6px 20px #0000000f',
        'sidebar-active': '0 1px 2px #00000029',
        card: '0 1px 2px #0000000d, 0 4px 14px #0000000a',
        sm: '0 1px 2px #0000000d',
        DEFAULT: '0 1px 3px #0000001a, 0 1px 2px #0000000f',
        md: '0 4px 12px #00000014, 0 1px 3px #0000000f',
        lg: '0 10px 24px -6px #0000001f, 0 4px 8px -4px #00000014',
      },
      borderRadius: {
        xl: 'var(--radius-xl)',
        lg: 'var(--radius-lg)',
        md: 'var(--radius-md)',
        sm: 'var(--radius-sm)',
      },
    },
  },
  plugins: [],
} satisfies Config
