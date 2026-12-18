// Tipos
import type { NFCe } from '@hotelmind/contracts'

// NFC-e
import { DocNFe } from '@/app/classes/DocNFCe'
import { NFCeError } from '@/app/errors/NFCeError'
import { SefazError } from '@/app/errors/SefazError'
import { SefazProvider } from '@/app/providers/SefazProvider'
import type { NFCeData, NFCeItem } from '@/app/types/nfce'
import {
  ler_retorno_autorizacao,
  type RetornoAutorizacao,
} from '@/app/utils/retorno_autorizacao'

// Broker
import { nfce_channel, nfce_queues } from '@/broker/channels/nfce/nfce_channel'
import { publish_nfce_returned } from '@/broker/messages/nfce/nfce_returned'

// Repositories
import {
  EmitenteRepository,
  NfceMensagemRepository,
  NfceRepository,
} from '@/core/repositories'

// Services
import { CertificadoService } from '@/core/services/certificado_service'
import { CryptoService } from '@/core/services/crypto_service'

// Lib
import { db } from '@/lib/prisma'

export async function consume_nfce_created() {
  const nfce_repository = new NfceRepository(db)
  const emitente_repository = new EmitenteRepository(db)
  const nfce_mensagem_repository = new NfceMensagemRepository(db)

  const crypto_service = new CryptoService()
  const certificado_service = new CertificadoService()

  await nfce_channel.consume(nfce_queues.created, async delivery => {
    if (!delivery) return

    try {
      const message: NFCe = JSON.parse(delivery.content.toString())

      const nfce = await nfce_repository.find_by_id(
        message.id,
        message.emitente_id
      )

      // Sem a nota não há o que emitir: a mensagem vai para a fila .dead.
      if (!nfce) {
        console.error(`Nota ${message.id} de nfce.created não encontrada.`)
        nfce_channel.nack(delivery, false, false)
        return
      }

      // Mensagem repetida de uma nota que já saiu do status inicial.
      if (nfce.status !== 'salva') {
        nfce_channel.ack(delivery)
        return
      }

      const emitente = await emitente_repository.find_by_emitente_id(
        nfce.emitente_id
      )

      if (!emitente) {
        throw new NFCeError(`Emitente da nota ${nfce.id} não encontrado.`)
      }

      if (!nfce.chave) {
        throw new NFCeError(`Nota ${nfce.id} sem chave de acesso.`)
      }

      const nfce_data: NFCeData = {
        indicador_presenca: nfce.indicador_presenca,
        destinatario: nfce.destinatario,
        transporte: nfce.transporte,
        intermediacao: nfce.intermediacao,
        emitente,
        serie: nfce.serie,
        numero: nfce.numero,
        codigo_numerico: nfce.codigo_numerico,
        data_emissao: nfce.data_emissao,
        itens: nfce.itens.map(item => ({
          codigo: item.codigo,
          gtin: item.gtin,
          descricao: item.descricao,
          ncm: item.ncm,
          cest: item.cest ?? undefined,
          codigo_beneficio: item.codigo_beneficio ?? undefined,
          cfop: item.cfop,
          unidade: item.unidade,
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
          // O item é tributado na mesma unidade e valor da venda.
          gtin_tributavel: item.gtin,
          unidade_tributavel: item.unidade,
          quantidade_tributavel: item.quantidade,
          valor_unitario_tributavel: item.valor_unitario,
          compoe_total: 1,
          frete: item.frete ?? undefined,
          desconto: item.desconto ?? undefined,
          outras_despesas: item.outras_despesas ?? undefined,
          icms: item.icms as NFCeItem['icms'],
          pis: (item.pis ?? undefined) as NFCeItem['pis'],
          cofins: (item.cofins ?? undefined) as NFCeItem['cofins'],
          ibscbs: (item.ibscbs ?? undefined) as NFCeItem['ibscbs'],
        })),
        pagamentos: nfce.pagamentos,
        informacoes_complementares:
          nfce.informacoes_complementares ?? undefined,
      }

      // Recupera chave privada e certificado.
      const credenciais = await emitente_repository.get_certificado_password(
        nfce.emitente_id
      )

      // Descriptografar pelo CryptoService
      const pfx = crypto_service.decrypt_if_present(credenciais?.certificado)
      const senha = crypto_service.decrypt_if_present(
        credenciais?.certificado_password
      )

      if (!pfx || !senha) {
        throw new NFCeError(`Emitente da nota ${nfce.id} sem certificado.`)
      }

      // Chaves PEM
      const { chave_privada, certificado } =
        certificado_service.extrair_chaves_pem(pfx, senha)

      const doc_nfce = new DocNFe({
        nfce: nfce_data,
        ambiente: nfce.ambiente,
        chave_privada,
        certificado,
      })

      // Monta e assina o XML.
      const { xml } = doc_nfce.makeXML()

      // Salva antes do envio, para a nota poder ser consultada depois.
      await nfce_repository.update(nfce.id, nfce.emitente_id, {
        status: 'pendente',
        xml,
      })

      const sefaz_provider = new SefazProvider({
        uf: emitente.estado,
        ambiente: nfce.ambiente,
        pfx: Buffer.from(pfx, 'base64'),
        passphrase: senha,
      })

      const id_lote = String(Date.now())

      let resposta: string | null = null
      let retorno: RetornoAutorizacao

      // Sem resposta (timeout, rede) a nota também fica pendente.
      try {
        resposta = await sefaz_provider.execute('nfce', {
          servico: 'autorizacao',
          xml_nfe: xml,
          id_lote,
        })
        retorno = ler_retorno_autorizacao(resposta)
      } catch (error) {
        if (!(error instanceof SefazError)) throw error

        retorno = {
          status: 'pendente',
          codigo_status: null,
          motivo: error.message,
          protocolo: null,
          data_autorizacao: null,
        }
      }

      await nfce_mensagem_repository.create({
        nfce_id: nfce.id,
        tipo: 'autorizacao',
        codigo_status: retorno.codigo_status,
        motivo: retorno.motivo.slice(0, 255),
        xml_retorno: resposta,
      })

      if (retorno.status !== 'autorizada') {
        console.error(
          `Nota ${nfce.id} ${retorno.status}: ${retorno.codigo_status} ${retorno.motivo}`
        )
      }

      await nfce_repository.update(nfce.id, nfce.emitente_id, {
        status: retorno.status,
        protocolo: retorno.protocolo,
        data_autorizacao: retorno.data_autorizacao,
      })

      await publish_nfce_returned(nfce.id, nfce.emitente_id, retorno.status)

      // Sem resultado, a mensagem fica na fila .dead para ser tratada.
      if (retorno.status === 'pendente') {
        nfce_channel.nack(delivery, false, false)
        return
      }

      nfce_channel.ack(delivery)
    } catch (error) {
      console.error('Falha ao consumir nfce.created', error)
      nfce_channel.nack(delivery, false, false)
    }
  })
}
