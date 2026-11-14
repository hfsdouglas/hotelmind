import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
} from '@hotelmind/ui'
import { Bell } from 'lucide-react'

interface NotificationsDropdownProps {
  /** `bar` is the icon button of the mobile bar; `sidebar` is the icon button
   * beside the user card (hidden when collapsed). `count` has no data source
   * yet: undefined or 0 shows no badge. */
  variant?: 'bar' | 'sidebar'
  count?: number
}

export function NotificationsDropdown({
  variant = 'bar',
  count = 0,
}: NotificationsDropdownProps) {
  const label = count > 0 ? `Notificações, ${count} não lidas` : 'Notificações'
  return (
    <Popover>
      <PopoverTrigger asChild>
        {variant === 'sidebar' ? (
          <button
            type="button"
            aria-label={label}
            className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground motion-reduce:transition-none"
          >
            <Bell className="size-5" aria-hidden="true" />
            <span className="sr-only">Notificações</span>
            {count > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold tabular-nums text-destructive-foreground ring-2 ring-sidebar"
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            className="relative"
          >
            <Bell className="size-5" aria-hidden="true" />
            {count > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-destructive ring-2 ring-background"
              />
            )}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        aria-label="Notificações"
        side={variant === 'bar' ? 'bottom' : 'top'}
        align={variant === 'bar' ? 'end' : 'start'}
        className="w-72 bg-popover p-2 text-popover-foreground"
      >
        <p className="px-2 py-1 text-sm font-medium">Notificações</p>
        <Separator className="my-1" />
        <p className="px-2 py-4 text-center text-xs text-muted-foreground">
          Nenhuma notificação.
        </p>
      </PopoverContent>
    </Popover>
  )
}
