import { Prisma } from 'invoicy-prisma-client'
import type {
  NfceRepository,
  NfceRequest,
  NfceResponse,
} from '@/core/repositories/nfce/nfce.repository'
import type { DB } from '@/lib/prisma'

export class PostgresNfceRepository implements NfceRepository {
  constructor(private readonly db: DB) {}

  async find_by_id(id: string, emitente_id: string) {
    const response = await this.db.nfce.findUnique({
      where: { id, emitente_id },
    })
    return response as unknown as NfceResponse | null
  }

  async create(data: NfceRequest & Pick<NfceResponse, 'codigo_numerico'>) {
    // Nas colunas Json, o Prisma só aceita nulo como `Prisma.DbNull`.
    const destinatario =
      data.destinatario === null ? Prisma.DbNull : data.destinatario
    const transporte =
      data.transporte === null ? Prisma.DbNull : data.transporte
    const intermediacao =
      data.intermediacao === null ? Prisma.DbNull : data.intermediacao

    const response = await this.db.nfce.create({
      data: {
        ...data,
        destinatario: destinatario as unknown as Prisma.InputJsonValue,
        transporte: transporte as unknown as Prisma.InputJsonValue,
        intermediacao: intermediacao as unknown as Prisma.InputJsonValue,
        pagamentos: data.pagamentos as unknown as Prisma.InputJsonValue,
      },
    })
    return response as unknown as NfceResponse
  }

  async update(
    id: string,
    emitente_id: string,
    data: Partial<Omit<NfceRequest, 'emitente_id'>>
  ) {
    const destinatario =
      data.destinatario === null ? Prisma.DbNull : data.destinatario
    const transporte =
      data.transporte === null ? Prisma.DbNull : data.transporte
    const intermediacao =
      data.intermediacao === null ? Prisma.DbNull : data.intermediacao

    const response = await this.db.nfce.update({
      where: { id, emitente_id },
      data: {
        ...data,
        destinatario: destinatario as unknown as Prisma.InputJsonValue,
        transporte: transporte as unknown as Prisma.InputJsonValue,
        intermediacao: intermediacao as unknown as Prisma.InputJsonValue,
        pagamentos: data.pagamentos as unknown as Prisma.InputJsonValue,
      },
    })
    return response as unknown as NfceResponse
  }
}
