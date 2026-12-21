// Tipos
import { gunzipSync } from 'node:zlib'
import type { NFSe } from '@hotelmind/contracts'

// NFS-e
import { DocNFSe } from '@/app/classes/DocNFSe'
import { NFSeError } from '@/app/errors/NFSeError'
import { SefinError } from '@/app/errors/SefinError'
import {
  SefinProvider,
  type SefinResposta,
} from '@/app/providers/SefinProvider'
import { montar_nfse_data } from '@/app/utils/nfse_data'

// Broker
import { nfse_channel, nfse_queues } from '@/broker/channels/nfse/nfse_channel'
import { publish_nfse_authorized } from '@/broker/messages/nfse/nfse_authorized'
import { publish_nfse_returned } from '@/broker/messages/nfse/nfse_returned'

// Repositories
import {
  EmitenteRepository,
  NfseMensagemRepository,
  NfseRepository,
} from '@/core/repositories'

// Services
import { CertificadoService } from '@/core/services/certificado_service'
import { CryptoService } from '@/core/services/crypto_service'

// Lib
import { db } from '@/lib/prisma'

interface RetornoEmissao {
  /** `pendente`: a resposta não decide a nota (erro do servidor ou corpo ilegível). */
  status: 'autorizada' | 'rejeitada' | 'pendente'
  codigo: string | null
  descricao: string
  chave_acesso: string | null
  n_nfse: string | null
  dh_proc: Date | null
  v_issqn: number | null
  v_liq: number | null
  xml: string | null
}

// A Sefin devolve os erros com a primeira letra maiúscula.
interface ErroSefin {
  Codigo?: string
  Descricao?: string
}

const SEM_RETORNO = {
  chave_acesso: null,
  n_nfse: null,
  dh_proc: null,
  v_issqn: null,
  v_liq: null,
  xml: null,
}

function ler_tag(xml: string, tag: string) {
  return xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1] ?? null
}

function ler_numero(valor: string | null) {
  return valor === null ? null : Number(valor)
}

/**
 * Lê a resposta do `POST /nfse`. Com a chave de acesso e o XML, a nota foi
 * gerada; com a lista de erros, foi rejeitada. Qualquer outra resposta não
 * decide a nota.
 *
 * @param resposta - Status HTTP e corpo JSON da Sefin Nacional.
 */
function ler_retorno_emissao(resposta: SefinResposta): RetornoEmissao {
  let corpo: Record<string, unknown>

  try {
    corpo = JSON.parse(resposta.body)
  } catch {
    return {
      status: 'pendente',
      codigo: null,
      descricao: `Resposta ilegível da Sefin Nacional (HTTP ${resposta.status}).`,
      ...SEM_RETORNO,
    }
  }

  const xml_gzip = corpo.nfseXmlGZipB64
  const chave_acesso = corpo.chaveAcesso

  if (typeof xml_gzip === 'string' && typeof chave_acesso === 'string') {
    const xml = gunzipSync(Buffer.from(xml_gzip, 'base64')).toString('utf8')
    const dh_proc = new Date(String(corpo.dataHoraProcessamento))

    return {
      status: 'autorizada',
      codigo: null,
      descricao: 'NFS-e gerada.',
      chave_acesso,
      n_nfse: ler_tag(xml, 'nNFSe'),
      dh_proc: Number.isNaN(dh_proc.getTime()) ? null : dh_proc,
      v_issqn: ler_numero(ler_tag(xml, 'vISSQN')),
      v_liq: ler_numero(ler_tag(xml, 'vLiq')),
      xml,
    }
  }

  const erros = (corpo.erro ?? corpo.erros) as ErroSefin[] | undefined

  if (resposta.status >= 400 && resposta.status < 500 && erros?.length) {
    const [primeiro] = erros

    return {
      status: 'rejeitada',
      codigo: primeiro.Codigo ?? null,
      descricao: erros
        .map(erro => `${erro.Codigo ?? ''} ${erro.Descricao ?? ''}`.trim())
        .join(' | '),
      ...SEM_RETORNO,
    }
  }

  return {
    status: 'pendente',
    codigo: null,
    descricao: `Resposta sem resultado da Sefin Nacional (HTTP ${resposta.status}).`,
    ...SEM_RETORNO,
  }
}

export async function consume_nfse_created() {
  const nfse_repository = new NfseRepository(db)
  const emitente_repository = new EmitenteRepository(db)
  const nfse_mensagem_repository = new NfseMensagemRepository(db)

  const crypto_service = new CryptoService()
  const certificado_service = new CertificadoService()

  await nfse_channel.consume(nfse_queues.created, async delivery => {
    if (!delivery) return

    try {
      const message: NFSe = JSON.parse(delivery.content.toString())

      const nfse = await nfse_repository.find_by_id(
        message.id,
        message.emitente_id
      )

      // Sem a nota não há o que emitir: a mensagem vai para a fila .dead.
      if (!nfse) {
        console.error(`Nota ${message.id} de nfse.created não encontrada.`)
        nfse_channel.nack(delivery, false, false)
        return
      }

      // Mensagem repetida de uma nota que já saiu do status inicial.
      if (nfse.status !== 'salva') {
        nfse_channel.ack(delivery)
        return
      }

      const emitente = await emitente_repository.find_by_emitente_id(
        nfse.emitente_id
      )

      if (!emitente) {
        throw new NFSeError(`Emitente da nota ${nfse.id} não encontrado.`)
      }

      // Recupera chave privada e certificado.
      const credenciais = await emitente_repository.get_certificado_password(
        nfse.emitente_id
      )

      // Descriptografar pelo CryptoService
      const pfx = crypto_service.decrypt_if_present(credenciais?.certificado)
      const senha = crypto_service.decrypt_if_present(
        credenciais?.certificado_password
      )

      if (!pfx || !senha) {
        throw new NFSeError(`Emitente da nota ${nfse.id} sem certificado.`)
      }

      // Chaves PEM
      const { chave_privada, certificado } =
        certificado_service.extrair_chaves_pem(pfx, senha)

      const nfse_data = montar_nfse_data(nfse, emitente)

      const doc_nfse = new DocNFSe({
        nfse: nfse_data,
        ambiente: nfse.tp_amb,
        chave_privada,
        certificado,
      })

      // Valida os dados, monta e assina a DPS.
      const { xml: xml_dps } = doc_nfse.makeXML()

      // Salva antes do envio, para a nota poder ser consultada depois.
      await nfse_repository.update(nfse.id, nfse.emitente_id, {
        status: 'pendente',
      })

      const sefin_provider = new SefinProvider({
        ambiente: nfse.tp_amb,
        pfx: Buffer.from(pfx, 'base64'),
        passphrase: senha,
      })

      let corpo: string | null = null
      let retorno: RetornoEmissao

      // Sem resposta (timeout, rede) a nota também fica pendente.
      try {
        const resposta = await sefin_provider.emitir(xml_dps)

        corpo = resposta.body
        retorno = ler_retorno_emissao(resposta)
      } catch (error) {
        if (!(error instanceof SefinError)) throw error

        retorno = {
          status: 'pendente',
          codigo: null,
          descricao: error.message,
          chave_acesso: null,
          n_nfse: null,
          dh_proc: null,
          v_issqn: null,
          v_liq: null,
          xml: null,
        }
      }

      const mensagem = await nfse_mensagem_repository.create({
        nfse_id: nfse.id,
        tipo: 'emissao',
        codigo: retorno.codigo,
        descricao: retorno.descricao.slice(0, 1000),
        retorno: corpo,
      })

      if (retorno.status !== 'autorizada') {
        console.error(
          `Nota ${nfse.id} ${retorno.status}: ${retorno.codigo} ${retorno.descricao}`
        )
      }

      await nfse_repository.update(nfse.id, nfse.emitente_id, {
        status: retorno.status,
        chave_acesso: retorno.chave_acesso,
        n_nfse: retorno.n_nfse,
        dh_proc: retorno.dh_proc,
        v_issqn: retorno.v_issqn,
        v_liq: retorno.v_liq,
        xml: retorno.xml,
      })

      await publish_nfse_returned(
        nfse.id,
        nfse.emitente_id,
        mensagem.id,
        retorno.status
      )

      if (retorno.status === 'autorizada') {
        await publish_nfse_authorized(nfse.id, nfse.emitente_id, mensagem.id)
      }

      // Sem resultado, a mensagem fica na fila .dead para ser tratada.
      if (retorno.status === 'pendente') {
        nfse_channel.nack(delivery, false, false)
        return
      }

      nfse_channel.ack(delivery)
    } catch (error) {
      console.error('Falha ao consumir nfse.created', error)
      nfse_channel.nack(delivery, false, false)
    }
  })
}
