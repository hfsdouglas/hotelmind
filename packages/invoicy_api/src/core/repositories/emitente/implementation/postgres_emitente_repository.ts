import type {
  EmitenteInput,
  EmitenteSemSegredos,
  UpdateEmitenteInput,
} from '@hotelmind/contracts'
import { Emitente } from '@/core/entities/emitente'
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import { to_entity } from '@/core/utils/to_entity'
import type { DB } from '@/lib/prisma'

export class PostgresEmitenteRepository implements EmitenteRepository {
  constructor(private readonly db: DB) {}

  async find_by_emitente_id(emitente_id: string) {
    const row = await this.db.emitente.findUnique({
      where: { emitente_id },
      omit: { certificado: true, certificado_password: true, csc_token: true },
    })
    return row as EmitenteSemSegredos | null
  }

  async create(data: EmitenteInput) {
    const row = await this.db.emitente.create({
      data,
      omit: { certificado: true, certificado_password: true, csc_token: true },
    })
    return row as EmitenteSemSegredos
  }

  async update(emitente_id: string, data: UpdateEmitenteInput) {
    const row = await this.db.emitente.update({
      where: { emitente_id },
      data,
    })
    return to_entity(Emitente, row)
  }

  async delete(emitente_id: string) {
    await this.db.emitente.delete({ where: { emitente_id } })
  }
}
