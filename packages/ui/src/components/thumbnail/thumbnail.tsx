import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface ThumbnailProps {
  /** Image URL; without it (or when it fails) the `fallback` is shown. */
  src?: string | null
  alt?: string
  /** Visual shown when there is no image (usually an icon). */
  fallback?: ReactNode
  className?: string
}

/** Small square image (menu item, product) with a bordered icon fallback. */
export function Thumbnail({
  src,
  alt = '',
  fallback,
  className,
}: ThumbnailProps) {
  return (
    <div
      className={cn(
        'flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted text-muted-foreground',
        className
      )}
      aria-hidden={src ? undefined : true}
    >
      {src ? (
        <img src={src} alt={alt} className="size-full object-cover" />
      ) : (
        fallback
      )}
    </div>
  )
}
