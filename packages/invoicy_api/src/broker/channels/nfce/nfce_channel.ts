import { broker } from '@/broker/broker'

export const nfce_queues = {
  created: 'nfce.created',
  returned: 'nfce.returned',
  authorized: 'nfce.authorized',
} as const

export const nfce_channel = await broker.createConfirmChannel()

await nfce_channel.assertQueue(`${nfce_queues.created}.dead`, {
  durable: true,
})

await nfce_channel.assertQueue(nfce_queues.created, {
  durable: true,
  deadLetterExchange: '',
  deadLetterRoutingKey: `${nfce_queues.created}.dead`,
})

await nfce_channel.assertQueue(`${nfce_queues.returned}.dead`, {
  durable: true,
})

await nfce_channel.assertQueue(nfce_queues.returned, {
  durable: true,
  deadLetterExchange: '',
  deadLetterRoutingKey: `${nfce_queues.returned}.dead`,
})

await nfce_channel.assertQueue(`${nfce_queues.authorized}.dead`, {
  durable: true,
})

await nfce_channel.assertQueue(nfce_queues.authorized, {
  durable: true,
  deadLetterExchange: '',
  deadLetterRoutingKey: `${nfce_queues.authorized}.dead`,
})
