// Errors
import {
  NfceNotAuthorizedError,
  NfceNotFoundError,
  NfceXmlNotFoundError,
} from '@/core/errors/nfce_errors'
import type { NfceRepository } from '@/core/repositories/nfce/nfce.repository'
// Repositories
import type { NfceMensagemRepository } from '@/core/repositories/nfce_mensagem/nfce_mensagem.repository'

export class DownloadNfceXmlUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly nfce_mensagem_repository: NfceMensagemRepository
  ) {}

  async execute(id: string) {
    const nfce = await this.nfce_repository.find_by_id(id)

    if (!nfce) {
      throw new NfceNotFoundError()
    }

    if (nfce.status !== 'autorizada') {
      throw new NfceNotAuthorizedError(nfce.status)
    }

    if (!nfce.xml) {
      throw new NfceXmlNotFoundError()
    }

    // O XML salvo é a NFe assinada; o protocolo vem na resposta da SEFAZ.
    const mensagens = await this.nfce_mensagem_repository.find_by_nfce_id(
      nfce.id,
      nfce.emitente_id
    )

    const retorno_autorizacao = mensagens
      .filter(mensagem => mensagem.tipo === 'autorizacao')
      .map(mensagem => mensagem.xml_retorno ?? '')
      .reverse()
      .find(xml_retorno => /<protNFe[\s>]/.test(xml_retorno))

    const prot_nfe = retorno_autorizacao?.match(
      /<protNFe[\s>][\s\S]*?<\/protNFe>/
    )?.[0]

    if (!prot_nfe) {
      throw new NfceXmlNotFoundError()
    }

    // Já autorizada, a NFe assinada e o protocolo formam o nfeProc.
    const nfe = nfce.xml.replace(/^<\?xml[^>]*\?>\s*/, '')
    const xml_autorizado = `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">${nfe}${prot_nfe}</nfeProc>`

    return xml_autorizado
  }
}
