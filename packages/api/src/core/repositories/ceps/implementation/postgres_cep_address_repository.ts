import type { ICepAddressRepository } from '@/core/repositories/ceps/cep_address.repository'
import type { CepAddress } from '@/core/services/cep_provider'
import type { DB } from '@/lib/prisma'

type Candidate = {
  logradouro: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  cmun: string | null
  updated_at: Date
}

/**
 * Fallback over every saved address table, across hotels on purpose (human
 * decision): each query selects only the public address columns, so owner
 * data (ids, hotel, guest, partner, number, complement) is never read.
 */
export class PostgresCepAddressRepository implements ICepAddressRepository {
  constructor(private readonly db: DB) {}

  async find_by_cep(cep: string): Promise<CepAddress | null> {
    const where = { cep, estrangeiro: false, cmun: { not: null } }
    const select = {
      logradouro: true,
      bairro: true,
      cidade: true,
      estado: true,
      cmun: true,
      updated_at: true,
    } as const
    const order = { updated_at: 'desc' } as const

    const [hospede, reserva_hospede, parceiro, hotel] = await Promise.all([
      this.db.hospedeEndereco.findFirst({ where, select, orderBy: order }),
      this.db.reservaHospedeEndereco.findFirst({
        where,
        select,
        orderBy: order,
      }),
      this.db.parceiroEndereco.findFirst({ where, select, orderBy: order }),
      this.db.hotelEndereco
        .findFirst({
          where: { cep, cmun: { not: null } },
          select: {
            rua: true,
            bairro: true,
            cidade: true,
            estado: true,
            cmun: true,
            updated_at: true,
          },
          orderBy: order,
        })
        .then(row =>
          row ? { ...row, logradouro: row.rua, rua: undefined } : null
        ),
    ])

    const [latest] = [hospede, reserva_hospede, parceiro, hotel]
      .filter(
        (row): row is Candidate =>
          row !== null && row.cidade !== null && row.estado !== null
      )
      .sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime())
    if (!latest) return null

    return {
      cep,
      logradouro: latest.logradouro,
      bairro: latest.bairro,
      cidade: latest.cidade as string,
      estado: latest.estado as string,
      cmun: latest.cmun,
    }
  }
}
