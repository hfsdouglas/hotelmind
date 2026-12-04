export class DiscountInvalidError extends Error {
  readonly code = 'DISCOUNT_INVALID'

  constructor(message = 'Desconto inválido.') {
    super(message)
    this.name = 'DiscountInvalidError'
  }
}

export class DiscountLimitExceededError extends Error {
  readonly code = 'DISCOUNT_LIMIT_EXCEEDED'

  constructor(
    message = 'O desconto informado excede o limite permitido para o seu perfil.'
  ) {
    super(message)
    this.name = 'DiscountLimitExceededError'
  }
}

export class DiscountAttemptsExceededError extends Error {
  readonly code = 'DISCOUNT_ATTEMPTS_EXCEEDED'

  constructor(
    message = 'Muitas tentativas de autorização. Aguarde alguns minutos e tente novamente.'
  ) {
    super(message)
    this.name = 'DiscountAttemptsExceededError'
  }
}
