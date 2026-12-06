import { Button, SuiteSyncLogo } from '@hotelmind/ui'
import { Menu } from 'lucide-react'
import { Link } from 'react-router-dom'

interface TopNavbarProps {
  onMenuToggle: () => void
}

export function TopNavbar({ onMenuToggle }: TopNavbarProps) {
  return (
    <header className="sticky top-0 z-50 flex h-14 items-center border-b border-primary-deeper bg-primary px-4 text-primary-foreground shadow-sm dark:bg-primary-deep">
      <Button
        variant="ghost"
        size="icon"
        onClick={onMenuToggle}
        aria-label="Menu"
        className="text-primary-foreground hover:bg-primary-deep hover:text-primary-foreground dark:hover:bg-primary-deeper"
      >
        <Menu className="h-5 w-5" />
      </Button>
      <Link
        to="/"
        aria-label="SuiteSync Admin — Ir para o dashboard"
        className="ml-2 inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <SuiteSyncLogo surface="on-primary" size="md" badge="ADMIN" />
      </Link>
    </header>
  )
}
