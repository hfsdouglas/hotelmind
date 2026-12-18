import { request } from 'node:https'
import { rootCertificates } from 'node:tls'
import { gzipSync } from 'node:zlib'

// Configurações
import { ICP_BRASIL_RAIZ_V10 } from '@/app/config/icp_brasil'
import { SEFIN_URLS } from '@/app/config/sefin'

// Erros
import { SefinError } from '@/app/errors/SefinError'

// Tipos
import type { Ambiente } from '@/app/types/ambiente'

interface SefinProviderProps {
  ambiente: Ambiente
  pfx: Buffer
  passphrase: string
}

/** Resposta crua da Sefin: o status HTTP e o corpo JSON em texto. */
export interface SefinResposta {
  status: number
  body: string
}

interface SefinProviderInterface {
  emitir(xml_dps: string): Promise<SefinResposta>
  consultar_nfse(chave: string): Promise<SefinResposta>
  consultar_dps(id_dps: string): Promise<SefinResposta>
  registrar_evento(chave: string, xml_pedido: string): Promise<SefinResposta>
  consultar_eventos(chave: string): Promise<SefinResposta>
}

export class SefinProvider implements SefinProviderInterface {
  constructor(private props: SefinProviderProps) {}

  /**
   * Função responsável por se comunicar com a API REST da Sefin Nacional NFS-e.
   * Usa TLS com autenticação mútua (certificado A1 do emitente). Devolve o
   * status e o corpo mesmo quando a Sefin rejeita o pedido (4xx), pois o motivo
   * vem no corpo; só falhas de rede e timeout viram `SefinError`.
   */
  async execute(
    method: 'GET' | 'POST' | 'HEAD',
    path: string,
    body?: object
  ): Promise<SefinResposta> {
    const url = `${SEFIN_URLS[this.props.ambiente]}${path}`
    const payload = body ? JSON.stringify(body) : undefined

    const headers: Record<string, string | number> = {
      accept: 'application/json',
    }

    if (payload) {
      headers['content-type'] = 'application/json'
      headers['content-length'] = Buffer.byteLength(payload)
    }

    const request_options = {
      method,
      pfx: this.props.pfx,
      // Mantém as CAs padrão e acrescenta a raiz da ICP-Brasil.
      ca: [...rootCertificates, ICP_BRASIL_RAIZ_V10],
      passphrase: this.props.passphrase,
      signal: AbortSignal.timeout(30_000),
      headers,
    }

    return new Promise((resolve, reject) => {
      // Falhas de rede (timeout, certificado, conexão); o original fica em `cause`.
      const rejeitar_erro_de_rede = (error: Error) => {
        const message = `Falha na comunicação com a Sefin Nacional: ${error.message}`
        reject(new SefinError(message, { cause: error }))
      }

      const rest_request = request(url, request_options, response => {
        const chunks: Buffer[] = []

        response.on('data', (chunk: Buffer) => chunks.push(chunk))
        response.on('error', rejeitar_erro_de_rede)
        response.on('end', () => {
          const status = response.statusCode ?? 0
          const body_texto = Buffer.concat(chunks).toString('utf8')
          resolve({ status, body: body_texto })
        })
      })

      rest_request.on('error', rejeitar_erro_de_rede)
      rest_request.end(payload)
    })
  }

  /** O XML trafega compactado em GZip e codificado em Base64. */
  private compactar(xml: string): string {
    return gzipSync(Buffer.from(xml, 'utf8')).toString('base64')
  }

  /**
   * Envia a DPS já assinada e gera a NFS-e (POST /nfse, síncrono).
   * Se a DPS traz a chave de uma nota existente, a Sefin faz a substituição.
   */
  async emitir(xml_dps: string): Promise<SefinResposta> {
    return this.execute('POST', '/nfse', {
      dpsXmlGZipB64: this.compactar(xml_dps),
    })
  }

  /** Consulta a NFS-e pela chave de acesso (GET /nfse/{chave}). */
  async consultar_nfse(chave: string): Promise<SefinResposta> {
    return this.execute('GET', `/nfse/${chave}`)
  }

  /** Recupera a chave de acesso pelo identificador da DPS (GET /dps/{id}). */
  async consultar_dps(id_dps: string): Promise<SefinResposta> {
    return this.execute('GET', `/dps/${id_dps}`)
  }

  /**
   * Registra um evento, como o cancelamento 101101 (POST /nfse/{chave}/eventos).
   * `xml_pedido` é o `pedRegEvento` completo e já assinado.
   */
  async registrar_evento(
    chave: string,
    xml_pedido: string
  ): Promise<SefinResposta> {
    return this.execute('POST', `/nfse/${chave}/eventos`, {
      pedidoRegistroEventoXmlGZipB64: this.compactar(xml_pedido),
    })
  }

  /** Lista os eventos de uma NFS-e (GET /nfse/{chave}/eventos). */
  async consultar_eventos(chave: string): Promise<SefinResposta> {
    return this.execute('GET', `/nfse/${chave}/eventos`)
  }
}
