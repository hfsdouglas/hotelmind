import { describe, expect, it, vi } from 'vitest'
import type { DB } from '@/lib/prisma'
import { BASE_ROUTES, seedRoutes } from './routes_seed'

describe('routes_seed', () => {
  it('defines the menu as Dashboard, Reservas, Recepção, Comercial, Usuários and Configurações, in order', () => {
    const item = (
      modulo: string,
      recurso: string,
      rota: string,
      icone: string,
      ordem: number
    ) => ({ modulo, recurso, rota, icone, ordem })

    expect(BASE_ROUTES).toEqual([
      item('Dashboard', 'Dashboard', '/', 'Hotel', 0),
      item(
        'Reservas',
        'Calendário',
        '/reservas/calendario',
        'CalendarDays',
        10
      ),
      item('Reservas', 'Reservas', '/reservas', 'CalendarDays', 11),
      item('Recepção', 'Hóspedes', '/recepcao/hospedes', 'Contact', 15),
      item('Comercial', 'Parceiros', '/comercial/parceiros', 'Handshake', 20),
      item('Comercial', 'Tarifários', '/tarifarios', 'CalendarRange', 21),
      item('Comercial', 'Orçamentos', '/reservas/orcamentos', 'Calculator', 22),
      item('Usuários', 'Usuários', '/usuarios', 'Users', 30),
      item('Usuários', 'Grupos', '/grupos', 'Shield', 31),
      item('Configurações', 'Hotel', '/configuracoes/hotel', 'Settings', 40),
      item(
        'Configurações',
        'Regimes de Alimentação',
        '/regimes_alimentacao',
        'Settings',
        41
      ),
      item(
        'Configurações',
        'Categorias',
        '/categorias_quartos',
        'Settings',
        42
      ),
      item('Configurações', 'Quartos', '/quartos', 'BedDouble', 43),
      item('Configurações', 'Estações', '/configuracoes/estacoes', 'Store', 44),
    ])
  })

  it('links to listing pages only, with no standalone create routes', () => {
    expect(BASE_ROUTES.filter(r => r.rota.endsWith('/novo'))).toEqual([])
  })

  it('gives the dashboard a hotel icon instead of the generic layout icon', () => {
    const dashboard = BASE_ROUTES.find(r => r.rota === '/')
    expect(dashboard?.icone).toBe('Hotel')
  })

  it('ensures each route path is unique', () => {
    const paths = BASE_ROUTES.map(r => r.rota)
    const uniquePaths = new Set(paths)
    expect(paths.length).toBe(uniquePaths.size)
  })

  it('runs seedRoutes and synchronizes routes idempotently without destroying existing data', async () => {
    const mockDb = {
      rota: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi
          .fn()
          .mockImplementation(({ data }) =>
            Promise.resolve({ id: `id-${data.rota}`, ...data })
          ),
        update: vi.fn(),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      hotel: {
        findMany: vi.fn().mockResolvedValue([{ id: 'hotel-1' }]),
      },
      rotaHotel: {
        findMany: vi.fn().mockResolvedValue([]),
        createMany: vi.fn().mockResolvedValue({ count: BASE_ROUTES.length }),
      },
      grupo: {
        findMany: vi.fn().mockResolvedValue([{ id: 'group-admin-1' }]),
      },
      grupoRota: {
        findMany: vi.fn().mockResolvedValue([]),
        createMany: vi.fn().mockResolvedValue({ count: BASE_ROUTES.length }),
      },
    } as unknown as DB

    const routes = await seedRoutes(mockDb)

    expect(routes).toHaveLength(BASE_ROUTES.length)
    expect(mockDb.rota.findFirst).toHaveBeenCalledTimes(BASE_ROUTES.length)
    expect(mockDb.rota.create).toHaveBeenCalledTimes(BASE_ROUTES.length)
    expect(mockDb.rota.updateMany).toHaveBeenCalled()
    expect(mockDb.rotaHotel.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ hotel_id: 'hotel-1' }),
      ]),
      skipDuplicates: true,
    })
    expect(mockDb.grupoRota.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ grupo_id: 'group-admin-1' }),
      ]),
      skipDuplicates: true,
    })
  })
})
