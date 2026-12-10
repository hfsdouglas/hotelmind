import { Loader2 } from 'lucide-react'

/**
 * Spinner shown at the right edge of a phone/e-mail input while the
 * background guest lookup runs (same placement as the CEP field). The parent
 * must be `relative`.
 */
export function ContactLookupSpinner() {
  return (
    <span
      role="status"
      aria-label="Buscando hóspede"
      className="pointer-events-none absolute top-2.5 right-3"
    >
      <Loader2
        aria-hidden="true"
        className="h-4 w-4 animate-spin text-muted-foreground"
      />
    </span>
  )
}
