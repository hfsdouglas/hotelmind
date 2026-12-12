import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

const TEETH = 50
const TOOTH_WIDTH = 300 / TEETH

function zigzag(top: boolean): string {
  const [low, high] = top ? [10, 2] : [0, 8]
  return Array.from(
    { length: TEETH + 1 },
    (_, i) => `${i * TOOTH_WIDTH},${i % 2 === 0 ? low : high}`
  ).join(' ')
}

function TornEdge({ top }: { top: boolean }) {
  const points = zigzag(top)
  return (
    <svg
      viewBox="0 0 300 10"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block h-2.5 w-full"
    >
      <polygon points={points} className="fill-card" />
      <polyline
        points={points}
        fill="none"
        strokeWidth="1"
        className="stroke-border"
      />
    </svg>
  )
}

export interface ReceiptPaperProps {
  children: ReactNode
  /** Accessible name of the receipt preview. */
  'aria-label'?: string
  /** `compact` is used by fiscal documents (smaller type, tighter rows). */
  density?: 'default' | 'compact'
  className?: string
}

/**
 * Preview of a thermal-printer receipt (80mm): monospace text on thermal
 * paper with torn top and bottom edges. Compose it with `ReceiptRow`,
 * `ReceiptDivider`, `ReceiptText`, `ReceiptSignature` and `ReceiptQrCode`.
 */
export function ReceiptPaper({
  children,
  'aria-label': ariaLabel,
  density = 'default',
  className,
}: ReceiptPaperProps) {
  return (
    <section
      aria-label={ariaLabel}
      className={cn('flex flex-col drop-shadow-sm', className)}
    >
      <TornEdge top />
      <div
        className={cn(
          'flex flex-col border-x border-border bg-card px-3 py-2.5 font-mono text-foreground',
          density === 'compact'
            ? 'gap-1 text-[10px] leading-tight'
            : 'gap-1.5 text-[11px] leading-snug'
        )}
      >
        {children}
      </div>
      <TornEdge top={false} />
    </section>
  )
}

export interface ReceiptRowProps {
  left: ReactNode
  right?: ReactNode
  strong?: boolean
  muted?: boolean
}

/** Two-column line (description on the left, value on the right). */
export function ReceiptRow({ left, right, strong, muted }: ReceiptRowProps) {
  return (
    <div
      className={cn('flex justify-between gap-2 tabular-nums', {
        'font-semibold': strong,
        'text-muted-foreground': muted,
      })}
    >
      <span className="min-w-0 break-words">{left}</span>
      {right !== undefined && <span className="shrink-0">{right}</span>}
    </div>
  )
}

export interface ReceiptTextProps {
  children: ReactNode
  align?: 'left' | 'center'
  strong?: boolean
  muted?: boolean
  /** Indents the line (sub-lines such as notes under an item). */
  indent?: boolean
}

/** Single line of free text. */
export function ReceiptText({
  children,
  align = 'left',
  strong,
  muted,
  indent,
}: ReceiptTextProps) {
  return (
    <p
      className={cn('break-words', {
        'text-center': align === 'center',
        'font-semibold': strong,
        'text-muted-foreground': muted,
        'pl-3': indent,
      })}
    >
      {children}
    </p>
  )
}

/** Dashed separator line. */
export function ReceiptDivider() {
  return (
    <hr className="my-0.5 border-0 border-t border-dashed border-input/70" />
  )
}

export interface ReceiptSignatureProps {
  label: string
  caption?: string
}

/** Signature line with label and optional caption below. */
export function ReceiptSignature({ label, caption }: ReceiptSignatureProps) {
  return (
    <div className="flex flex-col items-center gap-1 pb-0.5 pt-4 text-center">
      <div className="w-full border-b border-input" />
      <span className="font-semibold">{label}</span>
      {caption && <span className="text-muted-foreground">{caption}</span>}
    </div>
  )
}

const QR_SIZE = 21

function in_finder(x: number, y: number): boolean {
  const near = (v: number) => v <= 7
  const far = (v: number) => v >= QR_SIZE - 7
  return (near(x) && near(y)) || (far(x) && near(y)) || (near(x) && far(y))
}

function finder_cell(x: number, y: number): boolean {
  const lx = x >= QR_SIZE - 7 ? x - (QR_SIZE - 7) : x
  const ly = y >= QR_SIZE - 7 ? y - (QR_SIZE - 7) : y
  if (lx > 6 || ly > 6) return false
  const ring = lx === 0 || lx === 6 || ly === 0 || ly === 6
  const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4
  return ring || core
}

function seeded_bits(value: string): boolean[] {
  let state = 2166136261
  for (const char of value) {
    state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0
  }
  return Array.from({ length: QR_SIZE * QR_SIZE }, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state >>> 28 > 7
  })
}

export interface ReceiptQrCodeProps {
  /** Decorative seed; the pattern is a visual placeholder, not a real QR code. */
  value: string
  'aria-label'?: string
}

/** Decorative QR-like block shown on fiscal receipt previews. */
export function ReceiptQrCode({
  value,
  'aria-label': ariaLabel = 'QR Code',
}: ReceiptQrCodeProps) {
  const bits = seeded_bits(value)
  const cells: ReactNode[] = []
  for (let y = 0; y < QR_SIZE; y++) {
    for (let x = 0; x < QR_SIZE; x++) {
      const filled = in_finder(x, y) ? finder_cell(x, y) : bits[y * QR_SIZE + x]
      if (filled) {
        cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
      }
    }
  }
  return (
    <svg
      viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
      role="img"
      aria-label={ariaLabel}
      className="mx-auto my-1 size-16 fill-foreground"
    >
      {cells}
    </svg>
  )
}
