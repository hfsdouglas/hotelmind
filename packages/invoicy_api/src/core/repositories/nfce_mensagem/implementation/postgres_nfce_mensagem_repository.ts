import type {
  NfceMensagemRepository,
  NfceMensagemRequest,
  NfceMensagemResponse,
} from '@/core/repositories/nfce_mensagem/nfce_mensagem.repository'
import type { DB } from '@/lib/prisma'

export class PostgresNfceMensagemRepository implements NfceMensagemRepository {
  constructor(private readonly db: DB) {}

  async find_by_id(id: string, nfce_id: string) {
    const response = await this.db.nfceMensagem.findFirst({
      where: { id, nfce_id },
    })
    return response as NfceMensagemResponse | null
  }

  async find_by_nfce_id(nfce_id: string, emitente_id: string) {
    const response = await this.db.nfceMensagem.findMany({
      where: { nfce_id, nfce: { emitente_id } },
      orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
    })
    return response as NfceMensagemResponse[]
  }

  async create(data: NfceMensagemRequest) {
    const response = await this.db.nfceMensagem.create({ data })
    return response as NfceMensagemResponse
  }
}
