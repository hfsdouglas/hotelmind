export class CepInvalidError extends Error {
  constructor() {
    super('CEP deve ter 8 dígitos.')
    this.name = 'CepInvalidError'
  }
}

export class CepNotFoundError extends Error {
  constructor() {
    super('CEP não encontrado.')
    this.name = 'CepNotFoundError'
  }
}

export class CepServiceUnavailableError extends Error {
  constructor() {
    super('Serviço de consulta de endereços indisponível no momento.')
    this.name = 'CepServiceUnavailableError'
  }
}
