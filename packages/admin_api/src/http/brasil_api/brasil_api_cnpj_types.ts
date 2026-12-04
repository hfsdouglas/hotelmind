/**
 * Response of `GET /cnpj/v1/{cnpj}` (BrasilAPI `CNPJ`), only the fields the
 * lookup reads. Every other field (qsa, CNAEs, tax regime...) is ignored.
 */
export interface BrasilApiCnpj {
  cnpj: string
  razao_social: string
  nome_fantasia?: string | null
  email?: string | null
  ddd_telefone_1?: string | null
  cep?: string | null
  logradouro?: string | null
  numero?: string | null
  complemento?: string | null
  bairro?: string | null
  municipio?: string | null
  uf?: string | null
  codigo_municipio_ibge?: number | string | null
}
