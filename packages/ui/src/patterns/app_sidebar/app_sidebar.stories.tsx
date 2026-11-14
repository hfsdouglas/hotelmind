import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  BedDouble,
  Bell,
  CalendarDays,
  LayoutDashboard,
  Settings,
} from 'lucide-react'
import { useState } from 'react'
import { SuiteSyncLogo } from '../suite_sync_logo/suite_sync_logo'
import { AppSidebar, type NavSection } from './app_sidebar'

const SECTIONS: NavSection[] = [
  {
    id: 'operacao',
    label: 'Operação',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        href: '#dashboard',
        active: true,
      },
      {
        id: 'reservas',
        label: 'Reservas',
        icon: CalendarDays,
        href: '#reservas',
      },
      { id: 'quartos', label: 'Quartos', icon: BedDouble, href: '#quartos' },
      {
        id: 'alertas',
        label: 'Alertas',
        icon: Bell,
        href: '#alertas',
        badge: {
          count: 3,
          tone: 'destructive',
          label: '3 notificações não lidas',
        },
      },
    ],
  },
  {
    id: 'administracao',
    label: 'Administração',
    items: [
      {
        id: 'configuracoes',
        label: 'Configurações',
        icon: Settings,
        children: [
          { id: 'hotel', label: 'Hotel', href: '#hotel' },
          { id: 'tema', label: 'Tema', href: '#tema' },
        ],
      },
    ],
  },
]

function Demo({
  initialCollapsed = false,
  sections = SECTIONS,
}: {
  initialCollapsed?: boolean
  sections?: NavSection[]
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  return (
    <div className="h-[640px] bg-background p-2">
      <div
        id="story-sidebar"
        className={`h-full overflow-hidden rounded-xl border border-sidebar-border bg-sidebar shadow-sidebar-panel dark:shadow-none ${collapsed ? 'w-[4.5rem]' : 'w-[19rem]'}`}
      >
        <AppSidebar
          id="story-sidebar"
          brand={<SuiteSyncLogo size="lg" surface="on-primary" />}
          brandCollapsed={
            <SuiteSyncLogo size="md" iconOnly surface="on-primary" />
          }
          sections={sections}
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed(value => !value)}
          renderLink={({ to, children, ...rest }) => (
            <a href={to} {...rest}>
              {children}
            </a>
          )}
        />
      </div>
    </div>
  )
}

const meta = {
  title: 'Patterns/AppSidebar',
  component: Demo,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Demo>

export default meta
type Story = StoryObj<typeof meta>

export const Expanded: Story = { render: () => <Demo /> }
export const Collapsed: Story = {
  render: () => <Demo initialCollapsed />,
}
export const SubmenuOpen: Story = {
  render: () => (
    <Demo
      sections={SECTIONS.map(section => ({
        ...section,
        items: section.items.map(item =>
          item.children
            ? {
                ...item,
                children: item.children.map((child, index) => ({
                  ...child,
                  active: index === 0,
                })),
              }
            : { ...item, active: false }
        ),
      }))}
    />
  ),
}
