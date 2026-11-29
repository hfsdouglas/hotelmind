import { auth_handlers } from './auth/auth_handlers'
import { discount_authorization_handlers } from './auth/discount_authorization_handlers'
import { categorias_quartos_handlers } from './categorias_quartos/categorias_quartos_handlers'
import { ceps_handlers } from './ceps/ceps_handlers'
import { cnpjs_handlers } from './cnpjs/cnpjs_handlers'
import { dashboard_handlers } from './dashboard/dashboard_handlers'
import { fnrh_handlers } from './fnrh/fnrh_handlers'
import { grupos_handlers } from './grupos/grupos_handlers'
import { guests_handlers } from './guests/guests_handlers'
import { holidays_handlers } from './holidays/holidays_handlers'
import { hotel_configuracao_handlers } from './hotel_configuracao/hotel_configuracao_handlers'
import { orcamentos_handlers } from './orcamentos/orcamentos_handlers'
import { perfil_handlers } from './perfil/perfil_handlers'
import { quartos_handlers } from './quartos/quartos_handlers'
import { regimes_alimentacao_handlers } from './regimes_alimentacao/regimes_alimentacao_handlers'
import { reservas_handlers } from './reservas/reservas_handlers'
import { stations_handlers } from './stations/stations_handlers'
import { tarifarios_handlers } from './tarifarios/tarifarios_handlers'
import { usuarios_handlers } from './usuarios/usuarios_handlers'

export const handlers = [
  ...discount_authorization_handlers,
  ...auth_handlers,
  ...usuarios_handlers,
  ...grupos_handlers,
  ...guests_handlers,
  ...ceps_handlers,
  ...cnpjs_handlers,
  ...categorias_quartos_handlers,
  ...quartos_handlers,
  ...regimes_alimentacao_handlers,
  ...reservas_handlers,
  ...tarifarios_handlers,
  ...orcamentos_handlers,
  ...fnrh_handlers,
  ...hotel_configuracao_handlers,
  ...perfil_handlers,
  ...dashboard_handlers,
  ...holidays_handlers,
  ...stations_handlers,
]
