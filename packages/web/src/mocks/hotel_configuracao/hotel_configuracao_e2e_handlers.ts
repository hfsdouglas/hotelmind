import { HttpResponse, http } from 'msw'
import {
  LOGO_FUNDO_CLARO_DATA_URL,
  make_hotel_configuracao,
  make_hotel_tema,
} from './hotel_configuracao_handlers'

const BASE_URL = 'http://localhost:3000'

/** E2E only: hotel configuration with a light-background logo. */
export const hotel_configuracao_e2e_handlers = [
  http.get(`${BASE_URL}/hoteis/configuracao`, () =>
    HttpResponse.json(
      make_hotel_configuracao({
        nome_hotel: 'Hotel Mar Azul',
        nome_fantasia: 'Pousada Mar Azul',
        tema: make_hotel_tema({ logo_principal: LOGO_FUNDO_CLARO_DATA_URL }),
      })
    )
  ),
]
