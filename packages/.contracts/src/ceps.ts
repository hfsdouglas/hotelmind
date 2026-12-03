export type CepLookupSource = 'system' | 'brasil_api'

export interface CepLookupResult {
  cep: string
  logradouro: string | null
  bairro: string | null
  cidade: string
  estado: string
  cmun: string | null
  source: CepLookupSource
}
