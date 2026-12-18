import { request } from 'node:https'
import { rootCertificates } from 'node:tls'

// Configurações
import { ICP_BRASIL_RAIZ_V10 } from '@/app/config/icp_brasil'
import { NAMESPACE_NFE } from '@/app/config/namespaces'
import { WEBSERVICES } from '@/app/config/webservices'

// Erros
import { SefazError } from '@/app/errors/SefazError'

// Tipos
import type { Ambiente } from '@/app/types/ambiente'
import type { DocumentoFiscal } from '@/app/types/docs'
import type { DadosServico } from '@/app/types/servico'
import type { UF } from '@/app/types/uf'

// Utils
import { UFS } from '@/app/utils/uf'
import { get_webservice_url } from '@/app/utils/url'

interface SefazProviderInterface {
  execute(doc: DocumentoFiscal, dados: DadosServico): Promise<string>
  consultar_lote(doc: DocumentoFiscal, recibo: string): Promise<string>
  consultar_protocolo(doc: DocumentoFiscal, chave: string): Promise<string>
  consultar_servico(doc: DocumentoFiscal): Promise<string>
  autorizar(
    doc: DocumentoFiscal,
    xml_nfe: string,
    id_lote: string
  ): Promise<string>
  inutilizar(doc: DocumentoFiscal, xml_inutilizacao: string): Promise<string>
  cancelar(
    doc: DocumentoFiscal,
    xml_evento: string,
    id_lote: string
  ): Promise<string>
}

interface SefazProviderProps {
  uf: UF
  ambiente: Ambiente
  pfx: Buffer
  passphrase: string
}

export class SefazProvider implements SefazProviderInterface {
  constructor(private props: SefazProviderProps) {}

  /**
   * Função responsável por se comunicar com os webservices da SEFAZ, conforme do documento fiscal.
   * Coloca os dados no envelope SOAP 1.2 do serviço e devolve o XML de
   * resposta. O resultado da operação vem na tag `cStat` desse XML.
   */
  async execute(doc: DocumentoFiscal, dados: DadosServico): Promise<string> {
    const url = get_webservice_url(
      this.props.uf,
      doc,
      this.props.ambiente,
      dados.servico
    )

    const wsdl = WEBSERVICES[dados.servico].wsdl
    const xml_dados = this.criar_xml_por_servico(dados)
    const envelope = this.criar_envelope(wsdl, xml_dados)

    const request_options = {
      method: 'POST',
      pfx: this.props.pfx,
      // Mantém as CAs padrão e acrescenta a raiz da ICP-Brasil.
      ca: [...rootCertificates, ICP_BRASIL_RAIZ_V10],
      passphrase: this.props.passphrase,
      signal: AbortSignal.timeout(30_000),
      headers: {
        'content-type': 'application/soap+xml; charset=utf-8',
        'content-length': Buffer.byteLength(envelope),
      },
    }

    return new Promise((resolve, reject) => {
      // Falhas de rede (timeout, certificado, conexão); o original fica em `cause`.
      const rejeitar_erro_de_rede = (error: Error) => {
        const message = `Falha na comunicação com a SEFAZ: ${error.message}`
        reject(new SefazError(message, { cause: error }))
      }

      const soap_request = request(url, request_options, response => {
        const chunks: Buffer[] = []

        response.on('data', (chunk: Buffer) => chunks.push(chunk))
        response.on('error', rejeitar_erro_de_rede)
        response.on('end', () => {
          if (response.statusCode !== 200) {
            const message = `A SEFAZ respondeu com o status ${response.statusCode}.`
            reject(new SefazError(message))
            return
          }

          const body = Buffer.concat(chunks).toString('utf8')
          resolve(body)
        })
      })

      soap_request.on('error', rejeitar_erro_de_rede)
      soap_request.end(envelope)
    })
  }

  /** Envelope SOAP 1.2 com o XML na tag `nfeDadosMsg` (sem cabeçalho na 4.00). */
  private criar_envelope(wsdl: string, xml_dados: string): string {
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">',
      '<soap12:Body>',
      `<nfeDadosMsg xmlns="${NAMESPACE_NFE}/wsdl/${wsdl}">${xml_dados}</nfeDadosMsg>`,
      '</soap12:Body>',
      '</soap12:Envelope>',
    ].join('')
  }

  /** XML de entrada de cada web service (MOC 7.0, seção 5). */
  private criar_xml_por_servico(dados: DadosServico): string {
    switch (dados.servico) {
      case 'autorizacao':
        // Modo síncrono: obrigatório para uma nota no lote (NT 2025.001).
        return [
          `<enviNFe xmlns="${NAMESPACE_NFE}" versao="4.00">`,
          `<idLote>${dados.id_lote}</idLote>`,
          '<indSinc>1</indSinc>',
          dados.xml_nfe,
          '</enviNFe>',
        ].join('')

      case 'retorno_autorizacao':
        return [
          `<consReciNFe xmlns="${NAMESPACE_NFE}" versao="4.00">`,
          `<tpAmb>${this.props.ambiente}</tpAmb>`,
          `<nRec>${dados.recibo}</nRec>`,
          '</consReciNFe>',
        ].join('')

      case 'consulta_protocolo':
        return [
          `<consSitNFe xmlns="${NAMESPACE_NFE}" versao="4.00">`,
          `<tpAmb>${this.props.ambiente}</tpAmb>`,
          '<xServ>CONSULTAR</xServ>',
          `<chNFe>${dados.chave}</chNFe>`,
          '</consSitNFe>',
        ].join('')

      case 'status_servico': {
        const codigo_uf = UFS[this.props.uf].codigo

        return [
          `<consStatServ xmlns="${NAMESPACE_NFE}" versao="4.00">`,
          `<tpAmb>${this.props.ambiente}</tpAmb>`,
          `<cUF>${codigo_uf}</cUF>`,
          '<xServ>STATUS</xServ>',
          '</consStatServ>',
        ].join('')
      }

      case 'inutilizacao':
        // O `inutNFe` já chega completo e assinado.
        return dados.xml_inutilizacao

      case 'recepcao_evento':
        return [
          `<envEvento xmlns="${NAMESPACE_NFE}" versao="1.00">`,
          `<idLote>${dados.id_lote}</idLote>`,
          dados.xml_evento,
          '</envEvento>',
        ].join('')
    }
  }

  /** Resultado de um lote enviado em modo assíncrono (MOC, item 5.2). */
  async consultar_lote(doc: DocumentoFiscal, recibo: string): Promise<string> {
    return this.execute(doc, { servico: 'retorno_autorizacao', recibo })
  }

  /** Situação atual de uma nota pela chave de acesso (MOC, item 5.4). */
  async consultar_protocolo(
    doc: DocumentoFiscal,
    chave: string
  ): Promise<string> {
    return this.execute(doc, { servico: 'consulta_protocolo', chave })
  }

  /** Status do serviço da SEFAZ da UF (MOC, item 5.5). */
  async consultar_servico(doc: DocumentoFiscal): Promise<string> {
    return this.execute(doc, { servico: 'status_servico' })
  }

  /** Autoriza uma nota já assinada (MOC, item 5.1). */
  async autorizar(
    doc: DocumentoFiscal,
    xml_nfe: string,
    id_lote: string
  ): Promise<string> {
    return this.execute(doc, { servico: 'autorizacao', xml_nfe, id_lote })
  }

  /**
   * Inutiliza uma faixa de numeração (MOC, item 5.3).
   * `xml_inutilizacao` é o `inutNFe` completo e já assinado.
   */
  async inutilizar(
    doc: DocumentoFiscal,
    xml_inutilizacao: string
  ): Promise<string> {
    return this.execute(doc, { servico: 'inutilizacao', xml_inutilizacao })
  }

  /**
   * Cancela uma nota (MOC, itens 5.8 e 5.9).
   * `xml_evento` é a tag `evento` (tpEvento 110111) já assinada.
   */
  async cancelar(
    doc: DocumentoFiscal,
    xml_evento: string,
    id_lote: string
  ): Promise<string> {
    return this.execute(doc, {
      servico: 'recepcao_evento',
      xml_evento,
      id_lote,
    })
  }
}
