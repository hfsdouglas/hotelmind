// Configurações
import { UF_ENDPOINTS } from '@/app/configs/uf_endpoints'
import { WEBSERVICES } from '@/app/configs/webservices'

// Erros
import { SefazError } from '@/app/errors/SefazError'

// Tipos
import type { Ambiente } from '@/app/types/ambiente'
import type {
  AutorizadorContigencia,
  AutorizadorNFCe,
  AutorizadorNFe,
} from '@/app/types/autorizador'
import type { DocumentoFiscal } from '@/app/types/docs'
import type { ServicoSefaz } from '@/app/types/servico'
import type { UF } from '@/app/types/uf'

type Autorizador = AutorizadorNFe | AutorizadorNFCe | AutorizadorContigencia

/**
 * Busca a URL do webservice da SEFAZ que atende a UF.
 *
 * @param uf - Sigla do estado do emitente.
 * @param doc - Documento fiscal: `nfe` ou `nfce`.
 * @param ambiente - 1 = produção, 2 = homologação.
 * @param servico - Web service desejado.
 * @returns A URL completa (`https://...`) do serviço.
 * @throws SefazError quando a URL do serviço não está cadastrada.
 * @example
 * get_webservice_url('PR', 'nfce', 2, 'autorizacao')
 * // 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeAutorizacao4'
 */
export function get_webservice_url(
  uf: UF,
  doc: DocumentoFiscal,
  ambiente: Ambiente,
  servico: ServicoSefaz
): string {
  const endpoints = UF_ENDPOINTS[uf]
  const autorizador = endpoints[doc].autorizador

  const urls_do_documento: Partial<
    Record<Autorizador, Record<Ambiente, string>>
  > = WEBSERVICES[servico][doc]
  const url = urls_do_documento[autorizador]?.[ambiente]

  if (!url) {
    throw new SefazError(
      `URL do serviço ${servico} não cadastrada (${doc}, ${autorizador}).`
    )
  }

  return url
}
