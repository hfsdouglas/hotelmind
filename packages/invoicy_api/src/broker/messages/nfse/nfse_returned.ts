import type { NFSeRetorno } from '@hotelmind/contracts'
import { nfse_channel, nfse_queues } from '@/broker/channels/nfse/nfse_channel'

/** O resultado já está salvo, então uma falha na publicação é apenas registrada. */
export async function publish_nfse_returned(
  id: string,
  emitente_id: string,
  mensagem_id: string,
  status: NFSeRetorno['status']
) {
  try {
    const message: NFSeRetorno = { id, emitente_id, mensagem_id, status }
    const content = Buffer.from(JSON.stringify(message))

    nfse_channel.sendToQueue(nfse_queues.returned, content, {
      contentType: 'application/json',
      persistent: true,
    })

    await nfse_channel.waitForConfirms()
  } catch (error) {
    console.error(`Falha ao publicar nfse.returned da nota ${id}`, error)
  }
}
