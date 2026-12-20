import { consume_nfce_created } from '@/broker/consumers/nfce/nfce_created'
import { consume_nfse_created } from '@/broker/consumers/nfse/nfse_created'

// Consumers
await consume_nfce_created()
await consume_nfse_created()
