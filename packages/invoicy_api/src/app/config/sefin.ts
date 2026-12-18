import type { Ambiente } from '@/app/types/ambiente'

/**
 * URL base da API da Sefin Nacional NFS-e, por ambiente (1 = produção,
 * 2 = produção restrita). Derivadas das páginas do Swagger.
 */
export const SEFIN_URLS: Record<Ambiente, string> = {
  1: 'https://sefin.nfse.gov.br/SefinNacional',
  2: 'https://sefin.producaorestrita.nfse.gov.br/API/SefinNacional',
}
