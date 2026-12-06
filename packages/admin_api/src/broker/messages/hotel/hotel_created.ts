import type { Hotel as HotelMessage } from '@hotelmind/contracts'
import {
  hotel_channel,
  hotel_queues,
} from '@/broker/channels/hotel/hotel_channel'
import type { Hotel } from '@/core/entities/hotel'

/** The hotel is already saved, so a publish failure is only logged. */
export async function publish_hotel_created(hotel: Hotel) {
  try {
    const { tema, endereco, status, ...data } = hotel
    const message: HotelMessage = {
      ...data,
      status: status === 'N' ? 'N' : 'S',
      endereco: endereco && {
        cep: endereco.cep,
        logradouro: endereco.logradouro,
        numero: endereco.numero,
        complemento: endereco.complemento,
        bairro: endereco.bairro,
        cidade: endereco.cidade,
        estado: endereco.estado,
        pais: endereco.pais,
        estrangeiro: endereco.estrangeiro,
        cmun: endereco.cmun,
      },
    }
    const content = Buffer.from(JSON.stringify(message))

    hotel_channel.sendToQueue(hotel_queues.created, content, {
      contentType: 'application/json',
      persistent: true,
    })
    await hotel_channel.waitForConfirms()
  } catch (error) {
    console.error(`Failed to publish hotel.created for ${hotel.id}`, error)
  }
}
