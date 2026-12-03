import type { RotaMenu } from '@/types/auth'

export const menu_rotas_fixture: RotaMenu[] = [
  {
    id: 'rota-1',
    modulo: 'Geral',
    recurso: 'Dashboard',
    rota: '/',
    icone: 'LayoutDashboard',
    ordem: 1,
  },
  {
    id: 'rota-2',
    modulo: 'Reservas',
    recurso: 'Calendário',
    rota: '/reservas/calendario',
    icone: 'CalendarDays',
    ordem: 2,
  },
  {
    id: 'rota-3',
    modulo: 'Reservas',
    recurso: 'Orçamentos',
    rota: '/reservas/orcamentos',
    icone: 'CalendarDays',
    ordem: 3,
  },
  {
    id: 'rota-4',
    modulo: 'Comercial',
    recurso: 'Parceiros',
    rota: '/comercial/parceiros',
    icone: 'Handshake',
    ordem: 4,
  },
  {
    id: 'rota-5',
    modulo: 'Configurações',
    recurso: 'Hotel',
    rota: '/configuracoes/hotel',
    icone: 'Settings',
    ordem: 5,
  },
  {
    id: 'rota-6',
    modulo: 'Configurações',
    recurso: 'Estações',
    rota: '/configuracoes/estacoes',
    icone: 'Store',
    ordem: 44,
  },
]
