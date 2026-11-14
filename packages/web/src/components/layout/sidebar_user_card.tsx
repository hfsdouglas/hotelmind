import {
  SidebarUserCard as UiSidebarUserCard,
  type UserMenuItem,
} from '@hotelmind/ui'
import { LogOut, Moon, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAuth } from '@/hooks/use_auth'
import { useLogout } from '@/hooks/use_logout'
import { useTheme } from '@/hooks/use_theme'

interface SidebarUserCardProps {
  collapsed: boolean
  action?: ReactNode
}

export function SidebarUserCard({ collapsed, action }: SidebarUserCardProps) {
  const { session } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { logout } = useLogout()

  if (!session) return null

  const items: UserMenuItem[] = [
    {
      id: 'tema',
      label: theme === 'dark' ? 'Modo claro' : 'Modo escuro',
      icon: theme === 'dark' ? Sun : Moon,
      onSelect: toggleTheme,
    },
    {
      id: 'sair',
      label: 'Sair',
      icon: LogOut,
      destructive: true,
      separatorBefore: true,
      onSelect: logout,
    },
  ]

  return (
    <UiSidebarUserCard
      name={session.user.nome_completo}
      secondary={session.user.funcao ?? undefined}
      collapsed={collapsed}
      action={action}
      items={items}
    />
  )
}
