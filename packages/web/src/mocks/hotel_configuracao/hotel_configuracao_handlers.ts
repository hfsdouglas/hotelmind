import type { HotelConfiguracaoDTO, HotelTemaDTO } from '@hotelmind/contracts'
import { HttpResponse, http } from 'msw'

const BASE_URL = 'http://localhost:3000'

export const LOGO_FUNDO_CLARO_DATA_URL =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='40'><rect width='120' height='40' fill='%23123456'/></svg>"

export function make_hotel_tema(
  overrides: Partial<HotelTemaDTO> = {}
): HotelTemaDTO {
  return {
    id: 'tema-1',
    hotel_id: 'hotel-1',
    created_at: '2026-11-01T12:00:00.000Z',
    updated_at: '2026-11-01T12:00:00.000Z',
    logo_principal: null,
    logo_escuro: null,
    favicon: null,
    cor_primaria: '#123456',
    cor_secundaria: '#234567',
    cor_fundo: '#FFFFFF',
    cor_superficie: '#F5F5F5',
    cor_texto_principal: '#111111',
    cor_texto_secundario: '#666666',
    cor_destaque: '#FF8800',
    ...overrides,
  }
}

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

/**
 * Handler factory for specs: hotel configuration with the given overrides
 * (e.g. `aceita_pets` and `limite_idade_crianca_gratis`, spec 042).
 */
export function hotel_configuration_handler(
  overrides: Partial<HotelConfiguracaoDTO> = {}
) {
  return http.get(`${BASE_URL}/hoteis/configuracao`, () =>
    HttpResponse.json(make_hotel_configuracao(overrides))
  )
}
