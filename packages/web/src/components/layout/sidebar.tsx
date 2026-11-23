import { Avatar, AvatarFallback, Button, cn, Separator } from '@hotelmind/ui'
import { ChevronRight, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/use_auth'
import { useLogout } from '@/hooks/use_logout'
import { useTheme } from '@/hooks/use_theme'
import {
  buildNavigation,
  filterNavigation,
  normalizeSearchTerm,
} from './sidebar_navigation'
import { SidebarSearch } from './sidebar_search'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase()
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { session } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { logout } = useLogout()
  const { pathname } = useLocation()
  const [openModule, setOpenModule] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [collapsedWhileSearching, setCollapsedWhileSearching] = useState<
    Set<string>
  >(new Set())

  if (!session) return null

  const isSearching = normalizeSearchTerm(query) !== ''
  const navigation = filterNavigation(
    buildNavigation(session.rotas ?? []),
    query
  )

  function handleQueryChange(value: string) {
    setQuery(value)
    if (normalizeSearchTerm(value) === '') setCollapsedWhileSearching(new Set())
  }

  function clearQuery() {
    handleQueryChange('')
  }

  function handleLinkClick() {
    clearQuery()
    onClose()
  }

  function toggleModule(module: string, isExpanded: boolean) {
    if (isSearching) {
      setCollapsedWhileSearching(prev => {
        const next = new Set(prev)
        if (isExpanded) next.add(module)
        else next.delete(module)
        return next
      })
      return
    }
    setOpenModule(isExpanded ? null : module)
  }

  return (
    <aside
      className={cn(
        'absolute inset-y-0 left-0 z-50 flex w-80 flex-col border-r border-primary bg-primary-deep text-primary-foreground transition-transform duration-300',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      <div className="flex items-center justify-between border-b border-primary bg-primary-deeper p-4">
        <div className="flex min-w-0 items-center gap-3">
          {/* Avatar side = info block height (4 lines: name, role, hotel, Sair; 20 + 3 x 16 = 68px). Keep in sync if lines are added or removed. */}
          <Avatar tone="on_primary" className="size-[4.25rem] shrink-0">
            <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground font-semibold">
              {initials(session.user.nome_completo)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-primary-foreground">
              {session.user.nome_completo}
            </p>
            <p className="truncate text-xs text-primary-foreground/80">
              Gerente
            </p>
            <p className="truncate text-xs text-primary-foreground/80">
              {session.hotel.nome_fantasia}
            </p>
            {/* biome-ignore lint/a11y/useValidAnchor lint/a11y/useSemanticElements: tag <a> explicitamente solicitada para o link de Sair; role button mantem o item fora da lista de links */}
            <a
              href="#logout"
              role="button"
              onClick={e => {
                e.preventDefault()
                logout()
              }}
              className="block w-fit cursor-pointer text-xs text-primary-foreground/70 underline transition-colors hover:text-primary-foreground"
            >
              Sair
            </a>
          </div>
        </div>
        <div className="shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            className="size-8 shrink-0 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-darkest"
          >
            {theme === 'dark' ? (
              <Sun
                className="h-4 w-4"
                style={{ animation: 'themeToggle 0.5s ease-in-out' }}
              />
            ) : (
              <Moon
                className="h-4 w-4"
                style={{ animation: 'themeToggle 0.5s ease-in-out' }}
              />
            )}
          </Button>
        </div>
      </div>

      <Separator className="bg-primary" />

      <div className="shrink-0 px-2 py-3">
        <SidebarSearch
          value={query}
          onChange={handleQueryChange}
          onClear={clearQuery}
        />
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-2 pt-0">
        {isSearching && navigation.length === 0 && (
          <p
            role="status"
            className="px-3 py-6 text-center text-sm text-primary-foreground/70"
          >
            Nenhum item encontrado
          </p>
        )}
        {navigation.map(entry => {
          const Icon = entry.icon
          const isExpanded = isSearching
            ? !collapsedWhileSearching.has(entry.module)
            : openModule === entry.module

          if (
            entry.href &&
            (!entry.resources || entry.resources.length === 0)
          ) {
            return (
              <NavLink
                key={entry.module}
                to={entry.href}
                end
                onClick={handleLinkClick}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors text-primary-foreground/80 hover:bg-primary-deeper hover:text-primary-foreground',
                    isActive &&
                      'bg-primary-deeper font-medium text-primary-foreground'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {entry.module}
              </NavLink>
            )
          }

          const hasActiveChild = (entry.resources ?? []).some(
            r => r.href === pathname
          )

          return (
            <div key={entry.module}>
              <button
                type="button"
                onClick={() => toggleModule(entry.module, isExpanded)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors text-primary-foreground/80 hover:bg-primary-deeper hover:text-primary-foreground',
                  (hasActiveChild || isExpanded) &&
                    'bg-primary-deeper font-medium text-primary-foreground'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1 text-left">{entry.module}</span>
                <ChevronRight
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-200',
                    isExpanded && 'rotate-90'
                  )}
                />
              </button>
              <div
                className={cn(
                  'overflow-hidden transition-all duration-200',
                  isExpanded
                    ? isSearching
                      ? 'max-h-none'
                      : 'max-h-64'
                    : 'max-h-0'
                )}
              >
                <div className="ml-4 flex flex-col gap-1 py-1">
                  {(entry.resources ?? []).map(resource => (
                    <NavLink
                      key={resource.href}
                      to={resource.href}
                      end
                      onClick={handleLinkClick}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center rounded-md px-3 py-1.5 text-sm transition-colors text-primary-foreground/70 hover:bg-primary-darkest hover:text-primary-foreground',
                          isActive &&
                            'bg-primary-darkest/70 font-medium text-primary-foreground'
                        )
                      }
                    >
                      {resource.label}
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
