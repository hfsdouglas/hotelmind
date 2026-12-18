import type { NFCe } from '@hotelmind/contracts'
import { nfce_channel, nfce_queues } from '@/broker/channels/nfce/nfce_channel'
import { NfceRepository } from '@/core/repositories'
import { db } from '@/lib/prisma'

export async function consume_nfce_created() {
  const nfce_repository = new NfceRepository(db)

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

      // TODO: emitir na SEFAZ as notas com status `salva`.
      nfce_channel.ack(delivery)
    } catch (error) {
      console.error('Falha ao consumir nfce.created', error)
      nfce_channel.nack(delivery, false, false)
    }
  })
}
