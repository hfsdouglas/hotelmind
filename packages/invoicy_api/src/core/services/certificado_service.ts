import { CertificadoInvalidoError } from '@/core/errors/certificado_errors'
import { type ChavesPem, extrair_pem } from '@/lib/certificado'

export interface CertificadoProvider {
  extrair_pem(pfx: string, senha: string): ChavesPem
}

const default_provider: CertificadoProvider = { extrair_pem }

export class CertificadoService {
  constructor(
    private readonly provider: CertificadoProvider = default_provider
  ) {}

  /**
   * Devolve a chave privada e o certificado em PEM do .pfx em base64. Lança
   * `CertificadoInvalidoError` se o arquivo ou a senha não servirem.
   */
  extrair_chaves_pem(pfx: string, senha: string): ChavesPem {
    try {
      return this.provider.extrair_pem(pfx, senha)
    } catch (error) {
      throw new CertificadoInvalidoError(error)
    }
  }
}
