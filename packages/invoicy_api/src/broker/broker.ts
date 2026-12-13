import amqp from 'amqplib'

import { BROKER_URL } from '@/config/env'

if (!BROKER_URL) {
  throw new Error('BROKER_URL must be configured.')
}

export const broker = await amqp.connect(BROKER_URL)
