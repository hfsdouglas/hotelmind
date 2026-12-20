import type { NFSe } from '@hotelmind/contracts'
import { nfse_channel, nfse_queues } from '@/broker/channels/nfse/nfse_channel'
import type { NfseResponse } from '@/core/repositories/nfse/nfse.repository'

/** A nota já está salva, então uma falha na publicação é apenas registrada. */
export async function publish_nfse_created(nfse: NfseResponse) {
  try {
    const message: NFSe = {
      id: nfse.id,
      emitente_id: nfse.emitente_id,
      tp_amb: nfse.tp_amb,
      serie: nfse.serie,
      n_dps: nfse.n_dps,
    }
    const content = Buffer.from(JSON.stringify(message))

    nfse_channel.sendToQueue(nfse_queues.created, content, {
      contentType: 'application/json',
      persistent: true,
    })

    await nfse_channel.waitForConfirms()
  } catch (error) {
    console.error(`Falha ao publicar nfse.created da nota ${nfse.id}`, error)
  }
}
