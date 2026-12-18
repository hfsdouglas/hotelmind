import { Prisma } from 'invoicy-prisma-client'
import type {
  NfceRepository,
  NfceRequest,
  NfceResponse,
} from '@/core/repositories/nfce/nfce.repository'
import type { DB } from '@/lib/prisma'

export class PostgresNfceRepository implements NfceRepository {
  constructor(private readonly db: DB) {}

  async find_by_id(id: string, emitente_id?: string) {
    const response = await this.db.nfce.findUnique({
      where: { id, emitente_id },
      include: { itens: { orderBy: { numero_item: 'asc' } } },
    })

    if (!response) {
      return null
    }

    return this.to_response(response)
  }

  async create(data: NfceRequest & Pick<NfceResponse, 'codigo_numerico'>) {
    // Nas colunas Json, o Prisma só aceita nulo como `Prisma.DbNull`.
    const destinatario =
      data.destinatario === null ? Prisma.DbNull : data.destinatario
    const transporte =
      data.transporte === null ? Prisma.DbNull : data.transporte
    const intermediacao =
      data.intermediacao === null ? Prisma.DbNull : data.intermediacao

    const itens = data.itens.map((item, index) => ({
      ...item,
      numero_item: index + 1,
      icms: item.icms as Prisma.InputJsonValue,
      pis: this.to_json(item.pis),
      cofins: this.to_json(item.cofins),
      ibscbs: this.to_json(item.ibscbs),
    }))

    const response = await this.db.nfce.create({
      data: {
        ...data,
        destinatario: destinatario as unknown as Prisma.InputJsonValue,
        transporte: transporte as unknown as Prisma.InputJsonValue,
        intermediacao: intermediacao as unknown as Prisma.InputJsonValue,
        pagamentos: data.pagamentos as unknown as Prisma.InputJsonValue,
        itens: { create: itens },
      },
      include: { itens: { orderBy: { numero_item: 'asc' } } },
    })

    return this.to_response(response)
  }

  async update(
    id: string,
    emitente_id: string,
    data: Partial<Omit<NfceRequest, 'emitente_id' | 'itens'>>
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
      include: { itens: { orderBy: { numero_item: 'asc' } } },
    })

    return this.to_response(response)
  }

  // Json nulo vira `Prisma.DbNull`; o campo ausente fica como está.
  private to_json(value: unknown) {
    if (value === null) {
      return Prisma.DbNull
    }

    return value as Prisma.InputJsonValue | undefined
  }

  // Os campos Decimal do Prisma viram número.
  private to_response<T extends { itens: Record<string, unknown>[] }>(nfce: T) {
    const itens = nfce.itens.map(item => ({
      ...item,
      quantidade: Number(item.quantidade),
      valor_unitario: Number(item.valor_unitario),
      frete: item.frete === null ? null : Number(item.frete),
      desconto: item.desconto === null ? null : Number(item.desconto),
      outras_despesas:
        item.outras_despesas === null ? null : Number(item.outras_despesas),
    }))

    return { ...nfce, itens } as unknown as NfceResponse
  }
}
