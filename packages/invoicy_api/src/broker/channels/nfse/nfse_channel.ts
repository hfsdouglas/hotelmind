import { broker } from '@/broker/broker'

export const nfse_queues = {
  created: 'nfse.created',
  returned: 'nfse.returned',
} as const

export const nfse_channel = await broker.createConfirmChannel()

await nfse_channel.assertQueue(`${nfse_queues.created}.dead`, {
  durable: true,
})

await nfse_channel.assertQueue(nfse_queues.created, {
  durable: true,
  deadLetterExchange: '',
  deadLetterRoutingKey: `${nfse_queues.created}.dead`,
})

await nfse_channel.assertQueue(`${nfse_queues.returned}.dead`, {
  durable: true,
})

await nfse_channel.assertQueue(nfse_queues.returned, {
  durable: true,
  deadLetterExchange: '',
  deadLetterRoutingKey: `${nfse_queues.returned}.dead`,
})
