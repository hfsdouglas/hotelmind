export interface RotaMenu {
  modulo: string
  recurso: string
  rota: string
  icone?: string | null
  ordem: number
}

/** Route granted to a hotel, served by admin_api `GET /hotel/rotas`. */
export interface HotelRoute extends RotaMenu {
  id: string
  ativo: boolean
}

/** Routes of an access group (web_api `/grupos/:id/rotas`). */
export interface GroupRoutes {
  rota_ids: string[]
}
