/** IBGE codes of a CEP (BrasilAPI `IbgeCodes`); either may be missing or null. */
export interface BrasilApiIbgeCodes {
  city?: string | null
  state?: string | null
}

/** Response of `GET /cep/v2/{cep}` (BrasilAPI `AddressV2`). */
export interface BrasilApiAddressV2 {
  cep: string
  state: string
  city: string
  neighborhood: string | null
  street: string | null
  service?: string
  timezoneName?: string | null
  location?: unknown
  ibge?: BrasilApiIbgeCodes | null
}
