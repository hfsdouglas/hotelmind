import {
  Avatar,
  AvatarFallback,
  Button,
  cn,
  normalizeSearchTerm,
  Separator,
  SidebarSearch,
} from '@hotelmind/ui'
import {
  Building2,
  LayoutDashboard,
  LifeBuoy,
  Moon,
  Network,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/use_auth'
import { useLogout } from '@/hooks/use_logout'
import { useTheme } from '@/hooks/use_theme'

const NAV = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Hotéis', href: '/hoteis', icon: Building2 },
  { label: 'Rotas', href: '/rotas', icon: Network },
  { label: 'Usuários', href: '/usuarios', icon: ShieldCheck },
  { label: 'Suporte', href: '/suporte', icon: LifeBuoy },
]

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
  const [query, setQuery] = useState('')

  if (!session) return null

  const term = normalizeSearchTerm(query)
  const navigation = NAV.filter(item =>
    normalizeSearchTerm(item.label).includes(term)
  )

  function handleLinkClick() {
    setQuery('')
    onClose()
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
          {/* Same avatar size as the web sidebar. */}
          <Avatar tone="on_primary" className="size-[4.25rem] shrink-0">
            <AvatarFallback className="bg-primary-foreground/20 font-semibold text-primary-foreground">
              {initials(session.admin.nome_completo)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-primary-foreground">
              {session.admin.nome_completo}
            </p>
            <p className="truncate text-xs text-primary-foreground/80">
              Administrador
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
            className="size-8 shrink-0 text-primary-foreground/70 hover:bg-primary-darkest hover:text-primary-foreground"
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
          onChange={setQuery}
          onClear={() => setQuery('')}
        />
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-2 pt-0">
        {navigation.length === 0 && (
          <p
            role="status"
            className="px-3 py-6 text-center text-sm text-primary-foreground/70"
          >
            Nenhum item encontrado
          </p>
        )}
        {navigation.map(({ label, href, icon: Icon }) => {
          const isActive =
            href === '/dashboard'
              ? pathname === '/dashboard' || pathname === '/'
              : pathname.startsWith(href)

          return (
            <NavLink
              key={href}
              to={href}
              onClick={handleLinkClick}
              className={cn(
                'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-primary-foreground/80 transition-colors hover:bg-primary-deeper hover:text-primary-foreground',
                isActive &&
                  'bg-primary-deeper font-medium text-primary-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}
