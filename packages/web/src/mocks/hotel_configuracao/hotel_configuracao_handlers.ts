import type { HotelConfiguracaoDTO } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

/** Minimal configuration with no theme (no favicon) by default. */
export function make_hotel_configuracao(
  overrides: Partial<HotelConfiguracaoDTO> = {}
): HotelConfiguracaoDTO {
  return { tema: null, ...overrides } as HotelConfiguracaoDTO
}

export const hotel_configuracao_handlers = [
  http.get(`${BASE_URL}/hoteis/configuracao`, () =>
    HttpResponse.json(make_hotel_configuracao())
  ),
]
