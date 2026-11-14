import { AppShell, SuiteSyncLogo } from '@hotelmind/ui'
import { type ReactNode, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/use_auth'
import { useHotelConfiguracao } from '@/hooks/use_hotel_configuracao'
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
        size="md"
        surface={mobile ? 'auto' : 'on-primary'}
        iconOnly={iconOnly}
      />
    </Link>
  )
}

function hotel_initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase()
}

function HotelAvatar({
  name,
  favicon,
}: {
  name: string
  favicon?: string | null
}) {
  const [failed, setFailed] = useState(false)
  const show_image = Boolean(favicon) && !failed

  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground"
    >
      {show_image ? (
        <img
          src={favicon ?? undefined}
          alt=""
          className="size-full object-contain p-1"
          onError={() => setFailed(true)}
        />
      ) : (
        hotel_initials(name)
      )}
    </span>
  )
}

function Brand({ hotel_name }: { hotel_name: string }) {
  const { data: configuracao } = useHotelConfiguracao()

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <HomeLink />
      <div className="flex min-w-0 items-center gap-3">
        <HotelAvatar name={hotel_name} favicon={configuracao?.tema?.favicon} />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-sidebar-muted-foreground">
            Hotel
          </p>
          <p
            title={hotel_name}
            className="line-clamp-2 break-words text-sm font-semibold leading-snug text-sidebar-foreground"
          >
            {hotel_name}
          </p>
        </div>
      </div>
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
