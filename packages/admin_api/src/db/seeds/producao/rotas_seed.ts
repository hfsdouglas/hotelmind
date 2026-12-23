import 'dotenv/config'
import { fileURLToPath } from 'node:url'
import { type DB, db } from '@/lib/prisma'

export interface RouteSeedItem {
  /** Fixed so the group permissions stored in web_api stay valid. */
  id: string
  modulo: string
  recurso: string
  rota: string
  icone: string
  ordem: number
}

export const BASE_ROUTES: RouteSeedItem[] = [
  {
    modulo: 'Dashboard',
    recurso: 'Dashboard',
    id: '929f27cd-b2db-4e69-b3fa-3e0deecc44d6',
    rota: '/',
    icone: 'Hotel',
    ordem: 0,
  },
  {
    modulo: 'PDV',
    recurso: 'PDV',
    id: '3c3b8c33-8f73-4a6d-ab6e-3e55482bb4e4',
    rota: '/pdv',
    icone: 'ShoppingCart',
    ordem: 5,
  },
  {
    modulo: 'PDV',
    recurso: 'Comandas',
    id: '2c215e25-9c54-4868-a1f5-c9027ec605aa',
    rota: '/pdv/comandas',
    icone: 'ReceiptText',
    ordem: 6,
  },
  {
    modulo: 'A&B',
    recurso: 'Produtos',
    id: '5f705454-9f29-410d-be9f-7cf7b7fb7b9c',
    rota: '/aeb/produtos',
    icone: 'Package',
    ordem: 7,
  },
  {
    modulo: 'A&B',
    recurso: 'Fornecedores',
    id: '9eaad653-d64f-48fd-8e16-a7bf9b8f1896',
    rota: '/aeb/fornecedores',
    icone: 'Package',
    ordem: 7,
  },
  {
    modulo: 'A&B',
    recurso: 'Unidades',
    id: '780db17b-15fe-4ad3-b101-38644ec79cbc',
    rota: '/aeb/unidades',
    icone: 'Package',
    ordem: 7,
  },
  {
    modulo: 'A&B',
    recurso: 'Categorias',
    id: '1dc87611-e222-43d5-be99-880be26cf42c',
    rota: '/aeb/categorias',
    icone: 'Package',
    ordem: 7,
  },
  {
    modulo: 'Reservas',
    recurso: 'Calendário',
    id: 'a08e5d8a-9997-43c2-ba51-0b9b80a1d18a',
    rota: '/reservas/calendario',
    icone: 'CalendarDays',
    ordem: 10,
  },
  {
    modulo: 'Reservas',
    recurso: 'Reservas',
    id: '9cfd4619-4970-4e90-8617-6427f210cc12',
    rota: '/reservas',
    icone: 'CalendarDays',
    ordem: 11,
  },
  {
    modulo: 'Recepção',
    recurso: 'Hóspedes',
    id: '5bce669c-dbc6-4335-b14a-8e4be31c4969',
    rota: '/recepcao/hospedes',
    icone: 'Contact',
    ordem: 15,
  },
  {
    modulo: 'Recepção',
    recurso: 'Check-in',
    id: '1971ff12-625f-427d-ba76-93738d80eaab',
    rota: '/recepcao/check_in',
    icone: 'Contact',
    ordem: 16,
  },
  {
    modulo: 'Comercial',
    recurso: 'Parceiros',
    id: '46ae6e7e-2538-42d6-a1d4-38835d543be4',
    rota: '/comercial/parceiros',
    icone: 'Handshake',
    ordem: 20,
  },
  {
    modulo: 'Comercial',
    recurso: 'Tarifários',
    id: '634ba631-30ae-49bc-b725-f3c66629daff',
    rota: '/tarifarios',
    icone: 'CalendarRange',
    ordem: 21,
  },
  {
    modulo: 'Comercial',
    recurso: 'Orçamentos',
    id: '9dce8831-c81e-4588-944b-87afd2fbe26f',
    rota: '/reservas/orcamentos',
    icone: 'Calculator',
    ordem: 22,
  },
  {
    modulo: 'Usuários',
    recurso: 'Usuários',
    id: 'af33ace7-dcf3-461c-b78c-eb19faabb028',
    rota: '/usuarios',
    icone: 'Users',
    ordem: 30,
  },
  {
    modulo: 'Usuários',
    recurso: 'Grupos',
    id: '7dd65d3a-5295-4f74-83be-2107ae7f397c',
    rota: '/grupos',
    icone: 'Shield',
    ordem: 31,
  },
  {
    modulo: 'Configurações',
    recurso: 'Hotel',
    id: '3c461eda-f4ec-435d-9449-1ac8329e8db8',
    rota: '/configuracoes/hotel',
    icone: 'Settings',
    ordem: 40,
  },
  {
    modulo: 'Configurações',
    recurso: 'Regimes de Alimentação',
    id: 'a5e0104f-a293-4739-8b65-5bdbfcda7804',
    rota: '/regimes_alimentacao',
    icone: 'Settings',
    ordem: 41,
  },
  {
    modulo: 'Configurações',
    recurso: 'Categorias',
    id: '03221e6b-b16e-48bc-852c-029eb2b38d4f',
    rota: '/categorias_quartos',
    icone: 'Settings',
    ordem: 42,
  },
  {
    modulo: 'Configurações',
    recurso: 'Quartos',
    id: '2bb9ef56-7983-4f6b-afa9-c363aebf8beb',
    rota: '/quartos',
    icone: 'BedDouble',
    ordem: 43,
  },
  {
    modulo: 'Configurações',
    recurso: 'Estações',
    id: 'c1f4b7a2-6d3e-4f58-9a0b-2e7d5c81f4a6',
    rota: '/configuracoes/estacoes',
    icone: 'Store',
    ordem: 44,
  },
]

export async function seedRoutes(client: DB = db) {
  console.log('[PRODUÇÃO] Iniciando sincronização do catálogo de rotas...')

  const activeRoutes = []

  // 1. Sincroniza cada rota do catálogo BASE_ROUTES
  for (const item of BASE_ROUTES) {
    const existing = await client.rota.findFirst({
      where: { rota: item.rota },
    })

    if (existing) {
      const updated = await client.rota.update({
        where: { id: existing.id },
        data: {
          modulo: item.modulo,
          recurso: item.recurso,
          icone: item.icone,
          ordem: item.ordem,
          ativo: true,
        },
      })
      activeRoutes.push(updated)
    } else {
      const created = await client.rota.create({
        data: {
          id: item.id,
          modulo: item.modulo,
          recurso: item.recurso,
          rota: item.rota,
          icone: item.icone,
          ordem: item.ordem,
          ativo: true,
        },
      })
      activeRoutes.push(created)
    }
  }

  // 2. Desativa rotas que não pertencem mais ao catálogo oficial
  const basePaths = BASE_ROUTES.map(r => r.rota)
  const deactivated = await client.rota.updateMany({
    where: {
      rota: { notIn: basePaths },
      ativo: true,
    },
    data: {
      ativo: false,
    },
  })

  if (deactivated.count > 0) {
    console.log(`[PRODUÇÃO] Rotas obsoletas desativadas: ${deactivated.count}`)
  }

  // 3. Sincroniza com hotéis existentes (seguro para dev e produção)
  const hotels = await client.hotel.findMany({ select: { id: true } })
  console.log(
    `[PRODUÇÃO] Sincronizando rotas com ${hotels.length} hotel(is)...`
  )

  for (const hotel of hotels) {
    // Vincular todas as rotas ativas ao hotel em RotaHotel
    const existingHotelRoutes = await client.rotaHotel.findMany({
      where: { hotel_id: hotel.id },
      select: { rota_id: true },
    })
    const existingRouteIds = new Set(existingHotelRoutes.map(hr => hr.rota_id))

    const missingForHotel = activeRoutes
      .filter(r => !existingRouteIds.has(r.id))
      .map(r => ({ hotel_id: hotel.id, rota_id: r.id }))

    if (missingForHotel.length > 0) {
      await client.rotaHotel.createMany({
        data: missingForHotel,
        skipDuplicates: true,
      })
    }
  }

  console.log(
    `[PRODUÇÃO] Seed de rotas finalizado com sucesso! ${activeRoutes.length} rotas ativas.`
  )
  return activeRoutes
}

const is_direct_run =
  Boolean(process.argv[1]) &&
  (process.argv[1] === fileURLToPath(import.meta.url) ||
    process.argv[1].endsWith('rotas_seed.ts') ||
    process.argv[1].endsWith('rotas_seed.js'))

if (is_direct_run) {
  seedRoutes()
    .then(() => {
      console.log('[PRODUÇÃO] Seed de rotas executado com êxito.')
    })
    .catch(error => {
      console.error('[PRODUÇÃO] Falha ao rodar seed de rotas:', error)
      process.exit(1)
    })
    .finally(() => db.$disconnect())
}
