export class CnpjInvalidError extends Error {
  constructor() {
    super('CNPJ inválido.')
    this.name = 'CnpjInvalidError'
  }
}

export class CnpjNotFoundError extends Error {
  constructor() {
    super('CNPJ não encontrado.')
    this.name = 'CnpjNotFoundError'
  }
}

export class CnpjServiceUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Serviço de consulta de CNPJ indisponível no momento.', options)
    this.name = 'CnpjServiceUnavailableError'
  }
}
