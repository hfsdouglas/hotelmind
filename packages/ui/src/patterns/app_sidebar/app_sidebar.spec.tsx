import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Bell, LayoutDashboard, Settings } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import {
  AppSidebar,
  type AppSidebarProps,
  type NavSection,
  type RenderLinkProps,
} from './app_sidebar'

const SECTIONS: NavSection[] = [
  {
    id: 'geral',
    label: 'Geral',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        href: '/dashboard',
        active: true,
      },
      {
        id: 'alertas',
        label: 'Alertas',
        icon: Bell,
        href: '/alertas',
        badge: {
          count: 3,
          tone: 'destructive',
          label: '3 notificações não lidas',
        },
      },
    ],
  },
  {
    id: 'config',
    label: 'Administração',
    items: [
      {
        id: 'configuracoes',
        label: 'Configurações',
        icon: Settings,
        children: [
          { id: 'hotel', label: 'Hotel', href: '/config/hotel' },
          { id: 'tema', label: 'Tema', href: '/config/tema' },
        ],
      },
      {
        id: 'acesso',
        label: 'Acesso',
        icon: Bell,
        children: [{ id: 'usuarios', label: 'Usuários', href: '/acesso/u' }],
      },
    ],
  },
]

function renderSidebar(props: Partial<AppSidebarProps> = {}) {
  return render(
    <AppSidebar
      id="sidebar"
      brand={<span>Marca</span>}
      brandCollapsed={<span>M</span>}
      sections={SECTIONS}
      collapsed={false}
      onToggleCollapsed={vi.fn()}
      renderLink={({ to, children, ...rest }) => (
        <a href={to} {...rest}>
          {children}
        </a>
      )}
      {...props}
    />
  )
}

describe('AppSidebar', () => {
  it('shows visible labels when expanded and section headings', () => {
    renderSidebar()

    expect(screen.getByText('Dashboard')).not.toHaveClass('sr-only')
    expect(screen.getByText('Geral')).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'Navegação principal' })
    ).toBeInTheDocument()
  })

  it('keeps labels accessible but visually hidden when collapsed', () => {
    renderSidebar({ collapsed: true })

    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByText('Dashboard')).toHaveClass('sr-only')
  })

  it('marks the active item with aria-current', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    expect(screen.getByRole('link', { name: /Alertas/ })).not.toHaveAttribute(
      'aria-current'
    )
  })

  it('exposes badge count through the accessible name', () => {
    renderSidebar()

    expect(
      screen.getByRole('link', { name: /3 notificações não lidas/ })
    ).toBeInTheDocument()
  })

  it('shows a tooltip on hover when collapsed', async () => {
    const user = userEvent.setup()
    renderSidebar({ collapsed: true })

    await user.hover(screen.getByRole('link', { name: 'Dashboard' }))

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Dashboard')
  })

  it('shows a tooltip on keyboard focus when collapsed', async () => {
    renderSidebar({ collapsed: true })

    act(() => screen.getByRole('link', { name: 'Dashboard' }).focus())

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Dashboard')
  })

  it('toggle button reports its target and label', async () => {
    const user = userEvent.setup()
    const onToggleCollapsed = vi.fn()
    renderSidebar({ onToggleCollapsed })

    const toggle = screen.getByRole('button', { name: 'Recolher menu' })
    expect(toggle).toHaveAttribute('aria-controls', 'sidebar')
    await user.click(toggle)

    expect(onToggleCollapsed).toHaveBeenCalledTimes(1)
  })

  it('keeps the toggle in the same row as the brand, not floating over it', () => {
    renderSidebar()

    const toggle = screen.getByRole('button', { name: 'Recolher menu' })
    expect(toggle.className).not.toMatch(/\babsolute\b/)
    expect(toggle).toHaveClass('self-start')
    expect(toggle).toHaveClass('size-8')
    expect(toggle.parentElement).toBe(
      screen.getByText('Marca').parentElement?.parentElement
    )
  })

  it('labels the toggle "Expandir menu" when collapsed', () => {
    renderSidebar({ collapsed: true })

    expect(
      screen.getByRole('button', { name: 'Expandir menu' })
    ).toBeInTheDocument()
  })

  it('opens and closes a group with aria-expanded', async () => {
    const user = userEvent.setup()
    renderSidebar()

    const group = screen.getByRole('button', { name: 'Configurações' })
    expect(group).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('link', { name: 'Hotel' })
    ).not.toBeInTheDocument()

    await user.click(group)
    expect(group).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Hotel' })).toBeInTheDocument()

    await user.click(group)
    expect(group).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps every group closed by default, even the one with the active route', () => {
    const sections: NavSection[] = [
      {
        id: 'config',
        items: [
          {
            id: 'configuracoes',
            label: 'Configurações',
            icon: Settings,
            children: [
              {
                id: 'hotel',
                label: 'Hotel',
                href: '/c/hotel',
                active: true,
              },
            ],
          },
        ],
      },
    ]
    renderSidebar({ sections })

    const group = screen.getByRole('button', { name: 'Configurações' })
    expect(group).toHaveAttribute('aria-expanded', 'false')
    // jsdom has no Tailwind CSS: the list must carry the class that hides it.
    const list = document.getElementById(
      group.getAttribute('aria-controls') ?? ''
    )
    expect(list).toHaveClass('hidden')
    expect(list).not.toHaveClass('flex')
    expect(
      screen.queryByRole('link', { name: 'Hotel' })
    ).not.toBeInTheDocument()
  })

  it('keeps a single group open at a time (accordion)', async () => {
    const user = userEvent.setup()
    renderSidebar()

    const config = screen.getByRole('button', { name: 'Configurações' })
    const acesso = screen.getByRole('button', { name: 'Acesso' })
    await user.click(config)
    await user.click(acesso)

    expect(config).toHaveAttribute('aria-expanded', 'false')
    expect(acesso).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.queryByRole('link', { name: 'Hotel' })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Usuários' })).toBeInTheDocument()
  })

  it('renders resources without icons and modules with icons', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.click(screen.getByRole('button', { name: 'Configurações' }))

    expect(
      screen.getByRole('button', { name: 'Configurações' }).querySelector('svg')
    ).not.toBeNull()
    expect(
      screen.getByRole('link', { name: 'Hotel' }).querySelector('svg')
    ).toBeNull()
  })

  it('expands the sidebar instead of opening a flyout when a module is used while collapsed', async () => {
    const user = userEvent.setup()
    const onToggleCollapsed = vi.fn()
    renderSidebar({ collapsed: true, onToggleCollapsed })

    await user.click(screen.getByRole('button', { name: 'Configurações' }))

    expect(onToggleCollapsed).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens the clicked module once the sidebar is expanded', async () => {
    const user = userEvent.setup()
    const props = {
      id: 'sidebar',
      brand: <span>Marca</span>,
      sections: SECTIONS,
      onToggleCollapsed: vi.fn(),
      renderLink: ({ to, children, ...rest }: RenderLinkProps) => (
        <a href={to} {...rest}>
          {children}
        </a>
      ),
    }
    const { rerender } = render(<AppSidebar {...props} collapsed />)

    await user.click(screen.getByRole('button', { name: 'Configurações' }))
    rerender(<AppSidebar {...props} collapsed={false} />)

    expect(
      screen.getByRole('button', { name: 'Configurações' })
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('renders the search as a filled input with the selected-module color, not an outlined one', () => {
    renderSidebar()

    const input = screen.getByRole('searchbox', { name: 'Filtrar menu' })
    expect(input).toHaveClass('bg-sidebar-primary')
    expect(input).not.toHaveClass('bg-transparent')
    expect(input.className).not.toMatch(/\bborder(-sidebar-input)?\b/)
  })

  it('filters items ignoring accents and case', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.type(
      screen.getByRole('searchbox', { name: 'Filtrar menu' }),
      'CONFIGURACOES'
    )

    expect(
      screen.getByRole('button', { name: 'Configurações' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Dashboard' })
    ).not.toBeInTheDocument()
  })

  it('finds a child by its label and reveals it', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.type(
      screen.getByRole('searchbox', { name: 'Filtrar menu' }),
      'tema'
    )

    expect(screen.getByRole('link', { name: 'Tema' })).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Hotel' })
    ).not.toBeInTheDocument()
  })

  it('shows an empty state announced as status when nothing matches', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.type(
      screen.getByRole('searchbox', { name: 'Filtrar menu' }),
      'zzz'
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Nenhum item encontrado'
    )
  })

  it('hides the search when collapsed', () => {
    renderSidebar({ collapsed: true })

    expect(
      screen.queryByRole('button', { name: 'Buscar no menu' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('searchbox', { name: 'Filtrar menu' })
    ).not.toBeInTheDocument()
  })

  it('calls onNavigate when a link is used', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    renderSidebar({ onNavigate })

    await user.click(screen.getByRole('link', { name: 'Dashboard' }))

    expect(onNavigate).toHaveBeenCalled()
  })

  it('renders the footer slot', () => {
    renderSidebar({ footer: <div>Rodapé</div> })

    expect(screen.getByText('Rodapé')).toBeInTheDocument()
  })

  it('hides the footer divider when the footer renders nothing', () => {
    const EmptyFooter = () => null
    const { container } = renderSidebar({ footer: <EmptyFooter /> })

    const wrapper = container.querySelector('.border-t') as HTMLElement
    expect(wrapper).toBeEmptyDOMElement()
    expect(wrapper).toHaveClass('empty:hidden')
  })

  it('centers the module icons when collapsed, with no side padding or scrollbar offset', () => {
    renderSidebar({ collapsed: true })

    const dashboard = screen.getByRole('link', { name: 'Dashboard' })
    expect(dashboard).toHaveClass('justify-center', 'px-0')
    expect(dashboard).not.toHaveClass('px-3')
    expect(screen.getByRole('navigation')).toHaveClass('[scrollbar-width:none]')
  })

  it('keeps the side padding and scrollbar when expanded', () => {
    renderSidebar()

    const dashboard = screen.getByRole('link', { name: 'Dashboard' })
    expect(dashboard).toHaveClass('px-3')
    expect(screen.getByRole('navigation')).not.toHaveClass(
      '[scrollbar-width:none]'
    )
  })
})
