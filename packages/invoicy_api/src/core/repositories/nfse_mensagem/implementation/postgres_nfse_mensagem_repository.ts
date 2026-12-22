import type {
  NfseMensagemRepository,
  NfseMensagemRequest,
  NfseMensagemResponse,
} from '@/core/repositories/nfse_mensagem/nfse_mensagem.repository'
import type { DB } from '@/lib/prisma'

export class PostgresNfseMensagemRepository implements NfseMensagemRepository {
  constructor(private readonly db: DB) {}

  async find_by_id(id: string, nfse_id: string) {
    const response = await this.db.nfseMensagem.findFirst({
      where: { id, nfse_id },
    })
    return response as NfseMensagemResponse | null
  }

  async find_by_nfse_id(nfse_id: string, emitente_id: string) {
    const response = await this.db.nfseMensagem.findMany({
      where: { nfse_id, nfse: { emitente_id } },
      orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
    })
    return response as NfseMensagemResponse[]
  }

  async create(data: NfseMensagemRequest) {
    const response = await this.db.nfseMensagem.create({ data })
    return response as NfseMensagemResponse
  }
}
