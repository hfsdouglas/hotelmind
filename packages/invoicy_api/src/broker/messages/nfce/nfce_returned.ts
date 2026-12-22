import type { NFCeRetorno } from '@hotelmind/contracts'
import { nfce_channel, nfce_queues } from '@/broker/channels/nfce/nfce_channel'

/** O resultado já está salvo, então uma falha na publicação é apenas registrada. */
export async function publish_nfce_returned(
  id: string,
  emitente_id: string,
  mensagem_id: string,
  status: NFCeRetorno['status']
) {
  try {
    const message: NFCeRetorno = { id, emitente_id, mensagem_id, status }
    const content = Buffer.from(JSON.stringify(message))

    nfce_channel.sendToQueue(nfce_queues.returned, content, {
      contentType: 'application/json',
      persistent: true,
    })
    await nfce_channel.waitForConfirms()
  } catch (error) {
    console.error(`Falha ao publicar nfce.returned da nota ${id}`, error)
  }
}
