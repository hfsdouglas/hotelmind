import type { NFCe } from '@hotelmind/contracts'
import { nfce_channel, nfce_queues } from '@/broker/channels/nfce/nfce_channel'
import type { NfceResponse } from '@/core/repositories/nfce/nfce.repository'

/** A nota já está salva, então uma falha na publicação é apenas registrada. */
export async function publish_nfce_created(nfce: NfceResponse) {
  try {
    const message: NFCe = {
      id: nfce.id,
      emitente_id: nfce.emitente_id,
      ambiente: nfce.ambiente,
      serie: nfce.serie,
      numero: nfce.numero,
    }
    const content = Buffer.from(JSON.stringify(message))

    nfce_channel.sendToQueue(nfce_queues.created, content, {
      contentType: 'application/json',
      persistent: true,
    })
    await nfce_channel.waitForConfirms()
  } catch (error) {
    console.error(`Falha ao publicar nfce.created da nota ${nfce.id}`, error)
  }
}
