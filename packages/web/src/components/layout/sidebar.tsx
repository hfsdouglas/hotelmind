import { AppShell, SuiteSyncLogo } from '@hotelmind/ui'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/use_auth'
import { buildNavigation } from './build_navigation'
import { NotificationsDropdown } from './notifications_dropdown'
import { SidebarUserCard } from './sidebar_user_card'
import { SupportBanner } from './support_banner'

const STORAGE_KEY = 'suitesync-sidebar-collapsed'

function HomeLink({
  iconOnly = false,
  mobile = false,
}: {
  iconOnly?: boolean
  /** The mobile bar sits on the page background, not on the primary sidebar. */
  mobile?: boolean
}) {
  return (
    <Link
      to="/"
      aria-label="SuiteSync — Ir para o dashboard"
      className={`inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 ${mobile ? 'focus-visible:ring-ring' : 'focus-visible:ring-sidebar-foreground'}`}
    >
      <SuiteSyncLogo
        size={iconOnly || mobile ? 'md' : 'lg'}
        surface={mobile ? 'auto' : 'on-primary'}
        iconOnly={iconOnly}
      />
    </Link>
  )
}

function Brand({ hotel_name }: { hotel_name: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 py-3">
      <HomeLink />
      <p className="truncate text-base font-semibold text-sidebar-muted-foreground">
        {hotel_name}
      </p>
    </div>
  )
}

interface SidebarProps {
  children: ReactNode
}

/** Hotel app shell: sidebar navigation built from `session.rotas`. */
export function Sidebar({ children }: SidebarProps) {
  const { session } = useAuth()
  const { pathname } = useLocation()

  if (!session) return <>{children}</>

  return (
    <AppShell
      storageKey={STORAGE_KEY}
      brand={<Brand hotel_name={session.hotel.nome_fantasia} />}
      brandCollapsed={<HomeLink iconOnly />}
      mobileBrand={<HomeLink mobile />}
      sections={buildNavigation(session.rotas ?? [], pathname)}
      topBanner={<SupportBanner />}
      mobileActions={<NotificationsDropdown />}
      renderLink={({ to, ...props }) => <Link to={to} {...props} />}
      footer={({ collapsed }) => (
        <SidebarUserCard
          collapsed={collapsed}
          action={<NotificationsDropdown variant="sidebar" />}
        />
      )}
    >
      {children}
    </AppShell>
  )
}
