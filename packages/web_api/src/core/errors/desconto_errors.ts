export class DescontoInvalidError extends Error {
  readonly code = 'DESCONTO_INVALID'

  constructor(message = 'Desconto inválido.') {
    super(message)
    this.name = 'DescontoInvalidError'
  }
}

export class LimiteDescontoExceededError extends Error {
  readonly code = 'LIMITE_DESCONTO_EXCEEDED'

  constructor(
    message = 'O desconto informado excede o limite permitido para o seu perfil.'
  ) {
    super(message)
    this.name = 'LimiteDescontoExceededError'
  }
}

export class DescontoAttemptsExceededError extends Error {
  readonly code = 'DESCONTO_ATTEMPTS_EXCEEDED'

  constructor(
    message = 'Muitas tentativas de autorização. Aguarde alguns minutos e tente novamente.'
  ) {
    super(message)
    this.name = 'DescontoAttemptsExceededError'
  }
}
