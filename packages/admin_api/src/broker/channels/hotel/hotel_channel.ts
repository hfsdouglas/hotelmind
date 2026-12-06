import { broker } from '@/broker/broker'

export const hotel_queues = { created: 'hotel.created' } as const

export const hotel_channel = await broker.createConfirmChannel()

await hotel_channel.assertQueue(`${hotel_queues.created}.dead`, {
  durable: true,
})
await hotel_channel.assertQueue(hotel_queues.created, {
  durable: true,
  deadLetterExchange: '',
  deadLetterRoutingKey: `${hotel_queues.created}.dead`,
})
