import type { ComponentType, ReactNode } from 'react'
import { Avatar, AvatarFallback } from '../../components/avatar/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/dropdown_menu/dropdown_menu'

export interface UserMenuItem {
  id: string
  label: string
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
  destructive?: boolean
  /** Draws a separator above the item. */
  separatorBefore?: boolean
  onSelect: () => void
}

export interface SidebarUserCardProps {
  name: string
  secondary?: string
  collapsed?: boolean
  /** Trailing control (e.g. notifications bell), shown only when expanded. */
  action?: ReactNode
  items: UserMenuItem[]
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase()
}

export function SidebarUserCard({
  name,
  secondary,
  collapsed = false,
  action,
  items,
}: SidebarUserCardProps) {
  // The collapsed sidebar shows no user: expand it to reach the account menu.
  if (collapsed) return null

  return (
    <div className="flex w-full items-center gap-1 rounded-xl bg-sidebar-resource p-2 text-sidebar-foreground">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
          >
            <Avatar tone="on_primary" className="size-9">
              <AvatarFallback className="bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{name}</span>
              {secondary && (
                <span className="block truncate text-xs text-sidebar-muted-foreground">
                  {secondary}
                </span>
              )}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={8}
          className="min-w-56"
        >
          {items.map(item => {
            const Icon = item.icon
            return (
              <span key={item.id} className="contents">
                {item.separatorBefore && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  variant={item.destructive ? 'destructive' : 'default'}
                  onSelect={item.onSelect}
                >
                  {Icon && <Icon aria-hidden="true" />}
                  {item.label}
                </DropdownMenuItem>
              </span>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {action}
    </div>
  )
}
