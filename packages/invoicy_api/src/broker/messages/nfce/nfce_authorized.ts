import type { NFCeAutorizada } from '@hotelmind/contracts'
import { nfce_channel, nfce_queues } from '@/broker/channels/nfce/nfce_channel'

/** A autorização já está salva, então uma falha na publicação é apenas registrada. */
export async function publish_nfce_authorized(
  id: string,
  emitente_id: string,
  mensagem_id: string
) {
  try {
    const message: NFCeAutorizada = { id, emitente_id, mensagem_id }
    const content = Buffer.from(JSON.stringify(message))

    nfce_channel.sendToQueue(nfce_queues.authorized, content, {
      contentType: 'application/json',
      persistent: true,
    })
    await nfce_channel.waitForConfirms()
  } catch (error) {
    console.error(`Falha ao publicar nfce.authorized da nota ${id}`, error)
  }
}
