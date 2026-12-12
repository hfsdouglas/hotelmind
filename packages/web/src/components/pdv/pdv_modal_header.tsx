import { DialogClose, DialogDescription, DialogTitle } from '@hotelmind/ui'
import { X } from 'lucide-react'
import type { ElementType, ReactNode } from 'react'
import { PDV_FECHAR_MODAL } from '@/util/pdv_estilos'

interface PdvModalHeaderProps {
  title: ReactNode
  description?: ReactNode
  icon?: ElementType
  /** Extra content next to the title (e.g. a status badge). */
  titleAdornment?: ReactNode
  media?: ReactNode
  disabled?: boolean
}

/** Header shared by the POS dialogs: icon/media, title, subtitle and close. */
export function PdvModalHeader({
  title,
  description,
  icon: Icon,
  titleAdornment,
  media,
  disabled,
}: PdvModalHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {media}
        {Icon && (
          <div
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary-text"
          >
            <Icon className="size-4" />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <DialogTitle className="text-headline-md leading-5">
              {title}
            </DialogTitle>
            {titleAdornment}
          </div>
          {description && (
            <DialogDescription className="mt-0.5 text-body-sm">
              {description}
            </DialogDescription>
          )}
        </div>
      </div>
      <DialogClose
        aria-label="Fechar janela"
        disabled={disabled}
        className={PDV_FECHAR_MODAL}
      >
        <X className="size-3.5" aria-hidden="true" />
      </DialogClose>
    </header>
  )
}
