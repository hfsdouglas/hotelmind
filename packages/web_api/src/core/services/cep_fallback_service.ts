import type {
  CepAddress,
  ICepAddressSource,
} from '@/core/repositories/hospede_enderecos/cep_lookup.repository'

/**
 * Fallback used when the CEP provider is unavailable: asks every address
 * table (guests, partners, hotels) and returns the most recently updated
 * public address, projected to the 6 public fields.
 */
export class CepFallbackService {
  constructor(private readonly sources: ICepAddressSource[]) {}

  async find_by_cep(cep: string): Promise<CepAddress | null> {
    const rows = await Promise.all(
      this.sources.map(source => source.find_latest_by_cep(cep))
    )
    const [latest] = rows
      .filter(row => row !== null)
      .sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime())
    if (!latest) return null
    return {
      cep,
      logradouro: latest.logradouro,
      bairro: latest.bairro,
      cidade: latest.cidade,
      estado: latest.estado,
      cmun: latest.cmun,
    }
  }
}
