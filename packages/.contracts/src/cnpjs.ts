/**
 * Public company data of a CNPJ (Receita Federal through BrasilAPI). Only
 * these keys ever leave the API: partners (`qsa`), CNAEs, tax regime and
 * any other provider field are never exposed.
 */
export interface CnpjLookupResult {
  /** 14 digits, no mask. */
  cnpj: string
  razao_social: string
  nome_fantasia: string | null
  /** Lowercase. */
  email: string | null
  /** Digits only (DDD + number), 10 or 11 digits. */
  telefone: string | null
  /** 8 digits, no mask. */
  cep: string | null
  logradouro: string | null
  /** Kept as provided (may be `S/N`). */
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  /** UF; null when abroad (`EX`). */
  estado: string | null
  /** IBGE city code, 7 digits. */
  cmun: string | null
}
