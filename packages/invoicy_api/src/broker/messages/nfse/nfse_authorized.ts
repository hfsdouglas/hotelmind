import type { NFSeAutorizada } from '@hotelmind/contracts'
import { nfse_channel, nfse_queues } from '@/broker/channels/nfse/nfse_channel'

/** A autorização já está salva, então uma falha na publicação é apenas registrada. */
export async function publish_nfse_authorized(
  id: string,
  emitente_id: string,
  mensagem_id: string
) {
  try {
    const message: NFSeAutorizada = { id, emitente_id, mensagem_id }
    const content = Buffer.from(JSON.stringify(message))

    nfse_channel.sendToQueue(nfse_queues.authorized, content, {
      contentType: 'application/json',
      persistent: true,
    })

    await nfse_channel.waitForConfirms()
  } catch (error) {
    console.error(`Falha ao publicar nfse.authorized da nota ${id}`, error)
  }
}
