import type {
  EmitenteRepository,
  EmitenteRequest,
  EmitenteResponse,
} from '@/core/repositories/emitente/emitente.repository'
import type { DB } from '@/lib/prisma'

export class PostgresEmitenteRepository implements EmitenteRepository {
  constructor(private readonly db: DB) {}

  async find_by_emitente_id(emitente_id: string) {
    const response = await this.db.emitente.findUnique({
      where: { emitente_id },
      omit: {
        certificado: true,
        certificado_password: true,
        csc_token: true,
        invoicy_secret: true,
      },
    })
    return response as EmitenteResponse | null
  }

  async get_certificado_password(emitente_id: string) {
    const response = await this.db.emitente.findUnique({
      where: { emitente_id },
      select: { certificado: true, certificado_password: true },
    })
    return response
  }

  async create(data: EmitenteRequest) {
    const response = await this.db.emitente.create({
      data,
      omit: {
        certificado: true,
        certificado_password: true,
        csc_token: true,
        invoicy_secret: true,
      },
    })
    return response as EmitenteResponse
  }

  async update(
    emitente_id: string,
    data: Partial<Omit<EmitenteRequest, 'emitente_id'>>
  ) {
    const response = await this.db.emitente.update({
      where: { emitente_id },
      data,
      omit: {
        certificado: true,
        certificado_password: true,
        csc_token: true,
        invoicy_secret: true,
      },
    })
    return response as EmitenteResponse
  }

  async delete(emitente_id: string) {
    await this.db.emitente.delete({ where: { emitente_id } })
  }
}
