export class CertificadoInvalidoError extends Error {
  constructor(cause?: unknown) {
    super(
      'Não foi possível abrir o certificado. Confira o arquivo e a senha.',
      {
        cause,
      }
    )
    this.name = 'CertificadoInvalidoError'
  }
}
