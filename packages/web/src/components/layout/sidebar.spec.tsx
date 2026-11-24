import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext } from '@/contexts/auth_context'
import { ThemeProvider } from '@/contexts/theme_context'
import { server } from '@/mocks/server'
import { Sidebar } from './sidebar'

const rotas_hotel_a = [
  {
    id: 'r1',
    modulo: 'Geral',
    recurso: 'Dashboard',
    rota: '/',
    icone: 'LayoutDashboard',
    ordem: 1,
  },
  {
    id: 'r2',
    modulo: 'Reservas',
    recurso: 'Calendário',
    rota: '/reservas/calendario',
    icone: 'CalendarDays',
    ordem: 2,
  },
  {
    id: 'r3',
    modulo: 'Reservas',
    recurso: 'Orçamentos',
    rota: '/reservas/orcamentos',
    icone: 'CalendarDays',
    ordem: 3,
  },
  {
    id: 'r4',
    modulo: 'Configurações',
    recurso: 'Hotel',
    rota: '/configuracoes/hotel',
    icone: 'Settings',
    ordem: 4,
  },
  {
    id: 'r5',
    modulo: 'Acesso',
    recurso: 'Usuários',
    rota: '/usuarios',
    icone: 'Users',
    ordem: 5,
  },
]

// Hotel B has no "Usuários" resource
const rotas_hotel_b = rotas_hotel_a.filter(r => r.recurso !== 'Usuários')

function make_session(
  rotas: typeof rotas_hotel_a,
  hotel_id = 'h1',
  overrides: {
    user?: { id: string; nome_completo: string; email: string }
    hotel?: { nome_fantasia: string; nome_hotel: string }
  } = {}
) {
  return {
    user: overrides.user ?? {
      id: 'u1',
      nome_completo: 'Operador Teste',
      email: 'op@hotel.com',
    },
    hotel: {
      id: hotel_id,
      nome_fantasia: 'Hotel Luxo',
      nome_hotel: 'Hotel Luxo LTDA',
      ...overrides.hotel,
    },
    rotas,
  }
}

// jsdom has no stylesheet: a collapsed module keeps its links in the DOM
// inside a wrapper with the `max-h-0` utility.
function is_collapsed(element: HTMLElement) {
  return element.closest('.max-h-0') !== null
}

function LocationProbe() {
  const { pathname } = useLocation()
  return <span data-testid="pathname">{pathname}</span>
}

function renderSidebar(
  isOpen = true,
  onClose = vi.fn(),
  session = make_session(rotas_hotel_a)
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthContext.Provider
          value={{
            session,
            setSession: vi.fn(),
            clearSession: vi.fn(),
            isAuthenticated: true,
          }}
        >
          <MemoryRouter initialEntries={['/']}>
            <Sidebar isOpen={isOpen} onClose={onClose} />
            <LocationProbe />
          </MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

// The avatar is also a link (to /perfil); menu assertions look inside the nav.
const nav_menu = () => screen.getByRole('navigation')
const searchbox = () => screen.getByRole('searchbox', { name: 'Filtrar menu' })

describe('Sidebar', () => {
  it('avatar links to Meu perfil and closes the menu', async () => {
    const onClose = vi.fn()
    renderSidebar(true, onClose)

    const link = screen.getByRole('link', { name: 'Editar meu perfil' })
    expect(link).toHaveAttribute('href', '/perfil')
    await userEvent.click(link)

    expect(onClose).toHaveBeenCalled()
    expect(screen.getByTestId('pathname')).toHaveTextContent('/perfil')
  })

  it('renders user and hotel information', () => {
    renderSidebar()

    expect(screen.getByText('Hotel Luxo')).toBeInTheDocument()
    expect(screen.getByText('Operador Teste')).toBeInTheDocument()
  })

  it("shows the session user's initials in an on_primary avatar", () => {
    renderSidebar()

    expect(
      screen.getByText('OT').closest('[data-slot="avatar"]')
    ).toHaveAttribute('data-tone', 'on_primary')
  })

  it('uses the w-80 width instead of w-72', () => {
    renderSidebar()

    const aside = screen.getByRole('complementary')
    expect(aside).toHaveClass('w-80')
    expect(aside).not.toHaveClass('w-72')
  })

  it('gives the avatar a square size equal to the info block height', () => {
    renderSidebar()

    const avatar = screen.getByText('OT').closest('[data-slot="avatar"]')
    expect(avatar).toHaveClass('size-[4.25rem]', 'shrink-0')
    expect(avatar).not.toHaveClass('h-12')
    expect(avatar).not.toHaveClass('w-12')
    expect(avatar).not.toHaveClass('size-10')
    expect(avatar).toHaveAttribute('data-tone', 'on_primary')
  })

  it('keeps the 4px gap and 2px ring of the avatar primitive despite the size override', () => {
    renderSidebar()

    const avatar = screen.getByText('OT').closest('[data-slot="avatar"]')
    expect(avatar).toHaveClass('border-[2px]', 'p-1')
    expect(screen.getByText('OT')).toHaveClass('rounded-[9px]')
  })

  it("shows only the current session's user and hotel in the header", () => {
    renderSidebar(
      true,
      vi.fn(),
      make_session(rotas_hotel_b, 'h2', {
        user: { id: 'u2', nome_completo: 'Outra Pessoa', email: 'o@mar.com' },
        hotel: { nome_fantasia: 'Hotel Mar Azul', nome_hotel: 'Mar Azul LTDA' },
      })
    )

    expect(screen.getByText('OP')).toBeInTheDocument()
    expect(screen.getByText('Hotel Mar Azul')).toBeInTheDocument()
    expect(screen.queryByText('OT')).not.toBeInTheDocument()
    expect(screen.queryByText('Hotel Luxo')).not.toBeInTheDocument()
  })

  it('renders navigation links from rotas', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Geral' })).toBeInTheDocument()
    expect(screen.getByText('Calendário')).toBeInTheDocument()
    expect(screen.getByText('Configurações')).toBeInTheDocument()
  })

  describe('menu search', () => {
    it('renders the searchbox after the hotel name and before the navigation links', () => {
      renderSidebar()

      const hotel = screen.getByText('Hotel Luxo')
      const first_link = screen.getByRole('link', { name: 'Geral' })
      expect(
        hotel.compareDocumentPosition(searchbox()) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(
        searchbox().compareDocumentPosition(first_link) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
    })

    it('shows only the module with a resource match, expanded', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'calend')

      const link = screen.getByRole('link', { name: 'Calendário' })
      expect(is_collapsed(link)).toBe(false)
      expect(
        screen.getByRole('button', { name: 'Reservas' })
      ).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Orçamentos' })).toBeNull()
      expect(screen.queryByRole('link', { name: 'Hotel' })).toBeNull()
      expect(screen.queryByRole('link', { name: 'Geral' })).toBeNull()
    })

    it('shows every resource when the module label matches', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'reser')

      expect(
        screen.getByRole('link', { name: 'Calendário' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Orçamentos' })
      ).toBeInTheDocument()
    })

    it('ignores case and accents', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'CONFIGURACOES')

      expect(screen.getByRole('link', { name: 'Hotel' })).toBeInTheDocument()
    })

    it('matches the direct link by its resource label', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'dash')

      expect(screen.getByRole('link', { name: 'Geral' })).toBeInTheDocument()
      expect(within(nav_menu()).getAllByRole('link')).toHaveLength(1)
    })

    it('shows matching links of two modules at once', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'o')

      expect(
        screen.getByRole('link', { name: 'Orçamentos' })
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Hotel' })).toBeInTheDocument()
    })

    it('clears the term and calls onClose when a filtered link is clicked', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()
      renderSidebar(true, onClose)

      await user.type(searchbox(), 'calend')
      await user.click(screen.getByRole('link', { name: 'Calendário' }))

      expect(onClose).toHaveBeenCalledTimes(1)
      expect(searchbox()).toHaveValue('')
    })

    it('collapses a module on header click while searching, keeping the term', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'reser')
      await user.click(screen.getByRole('button', { name: 'Reservas' }))

      expect(
        is_collapsed(screen.getByRole('link', { name: 'Calendário' }))
      ).toBe(true)
      expect(searchbox()).toHaveValue('reser')
    })

    it('issues no HTTP request while typing', async () => {
      const user = userEvent.setup()
      const on_request = vi.fn()
      server.events.on('request:start', ({ request }) => {
        // GET /perfil (avatar photo) is unrelated to the menu search.
        if (!request.url.endsWith('/perfil')) on_request()
      })
      renderSidebar()

      await user.type(searchbox(), 'calend')

      server.events.removeAllListeners('request:start')
      expect(on_request).not.toHaveBeenCalled()
    })

    it('shows the empty state as a status when nothing matches', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'xyz')

      expect(screen.getByRole('status')).toHaveTextContent(
        'Nenhum item encontrado'
      )
      expect(within(nav_menu()).queryAllByRole('link')).toHaveLength(0)
    })

    it('shows the full menu for a whitespace-only term', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), '   ')

      expect(screen.queryByRole('status')).toBeNull()
      expect(screen.getByRole('link', { name: 'Geral' })).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Reservas' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Configurações' })
      ).toBeInTheDocument()
    })

    it('restores the previous expansion after clearing the term', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.click(screen.getByRole('button', { name: 'Reservas' }))
      await user.type(searchbox(), 'hotel')
      await user.clear(searchbox())

      expect(
        is_collapsed(screen.getByRole('link', { name: 'Calendário' }))
      ).toBe(false)
      expect(is_collapsed(screen.getByRole('link', { name: 'Hotel' }))).toBe(
        true
      )
    })

    it('clears the filter with Escape and restores the full menu', async () => {
      const user = userEvent.setup()
      renderSidebar()

      await user.type(searchbox(), 'xyz')
      await user.keyboard('{Escape}')

      expect(searchbox()).toHaveValue('')
      expect(screen.queryByRole('status')).toBeNull()
      expect(
        screen.getByRole('button', { name: 'Reservas' })
      ).toBeInTheDocument()
    })

    it('shows no status for empty rotas until a term is typed', async () => {
      const user = userEvent.setup()
      renderSidebar(true, vi.fn(), make_session([]))

      expect(screen.queryByRole('status')).toBeNull()
      await user.type(searchbox(), 'a')

      expect(screen.getByRole('status')).toHaveTextContent(
        'Nenhum item encontrado'
      )
    })
  })

  describe('hotel isolation', () => {
    it('never reveals items that are not in the current hotel session', async () => {
      const user = userEvent.setup()
      renderSidebar(true, vi.fn(), make_session(rotas_hotel_b, 'h2'))

      await user.type(searchbox(), 'usu')

      expect(screen.getByRole('status')).toHaveTextContent(
        'Nenhum item encontrado'
      )
      expect(screen.queryByRole('link', { name: 'Usuários' })).toBeNull()
    })

    it.each([
      'a',
      're',
      'hotel',
    ])('renders only hotel B hrefs when searching "%s"', async term => {
      const user = userEvent.setup()
      renderSidebar(true, vi.fn(), make_session(rotas_hotel_b, 'h2'))

      await user.type(searchbox(), term)

      const allowed = rotas_hotel_b.map(r => r.rota)
      const links = within(nav_menu()).queryAllByRole('link')
      for (const link of links) {
        expect(allowed).toContain(link.getAttribute('href'))
      }
      expect(links.map(l => l.getAttribute('href'))).not.toContain('/usuarios')
    })
  })
})

// Characterization: markup order and scroll area that the spacing fix must keep.
describe('sidebar layout structure', () => {
  it('orders user block, searchbox and navigation, with the search outside the scroll area', () => {
    renderSidebar()

    const nav = screen.getByRole('navigation')
    const first_link = screen.getByRole('link', { name: 'Geral' })
    const user_name = screen.getByText('Operador Teste')

    expect(nav).toContainElement(first_link)
    expect(nav).not.toContainElement(searchbox())
    expect(
      user_name.compareDocumentPosition(searchbox()) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      searchbox().compareDocumentPosition(nav) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(nav).toHaveClass('overflow-y-auto')
  })
})

// jsdom has no CSS, so the spacing rhythm is asserted through utility classes.
// Rhythm: user block -> Separator (no margin) -> search wrapper (px-2 py-3)
// -> nav (px-2 pb-2 pt-0). Gap user->input = pt-3 (12px) = gap input->first
// resource = pb-3 (12px) + nav pt-0; no stacked padding from nav or Separator.
describe('sidebar spacing', () => {
  const tokens = (el: Element) => Array.from(el.classList)
  const search_wrapper = () => {
    // searchbox -> SidebarSearch root (relative) -> wrapper owned by Sidebar
    const wrapper = searchbox().parentElement?.parentElement
    if (!wrapper) throw new Error('search wrapper not found')
    return wrapper
  }

  it('gives the search wrapper symmetric vertical padding (py-3) and px-2', () => {
    renderSidebar()

    expect(tokens(search_wrapper())).toEqual(
      expect.arrayContaining(['shrink-0', 'px-2', 'py-3'])
    )
  })

  it('does not stack padding between search wrapper and nav (nav pt-0, px-2, pb-2, no p-2)', () => {
    renderSidebar()

    const nav = tokens(screen.getByRole('navigation'))
    expect(nav).toEqual(expect.arrayContaining(['px-2', 'pb-2', 'pt-0']))
    expect(nav).not.toContain('p-2')
  })

  it('keeps the Separator free of margins so it does not add to the gaps', () => {
    const { container } = renderSidebar()

    const separator = container.querySelector('[data-orientation="horizontal"]')
    expect(separator).not.toBeNull()
    expect(
      tokens(separator as Element).filter(c => /^-?m[trblxy]?-/.test(c))
    ).toEqual([])
  })
})
