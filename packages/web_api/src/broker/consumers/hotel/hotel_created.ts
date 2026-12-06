import {
  hotel_channel,
  hotel_queues,
} from '@/broker/channels/hotel/hotel_channel'
import { Hotel } from '@/core/entities/hotel'
import { HotelAddress } from '@/core/entities/hotel_address'
import { HotelRepository } from '@/core/repositories'
import { db } from '@/lib/prisma'
import { hotel_created_schema } from '@/schemas/hotels/hotel_created_schema'

export async function consume_hotel_created() {
  const hotel_repository = new HotelRepository(db)

  await hotel_channel.consume(hotel_queues.created, async delivery => {
    if (!delivery) return

    try {
      const payload = JSON.parse(delivery.content.toString())
      const data = hotel_created_schema.parse(payload)

      // A redelivered message must not create the hotel again
      if (!(await hotel_repository.findById(data.id))) {
        const endereco = data.endereco && new HotelAddress(data.endereco)
        await hotel_repository.create(Hotel.create({ ...data, endereco }))
      }

      hotel_channel.ack(delivery)
    } catch (error) {
      console.error('Failed to consume hotel.created', error)
      hotel_channel.nack(delivery, false, false)
    }
  })
}
