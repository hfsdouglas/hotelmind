export class OrcamentoNotFoundError extends Error {
  constructor(message = 'Orçamento não encontrado.') {
    super(message)
    this.name = 'OrcamentoNotFoundError'
  }
}

export class OrcamentoValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OrcamentoValidationError'
  }
}

export class OrcamentoNaoConversivelError extends Error {
  constructor(
    message = 'Somente orçamentos pendentes ou aprovados podem ser convertidos em reserva.'
  ) {
    super(message)
    this.name = 'OrcamentoNaoConversivelError'
  }
}

export class OrcamentoConvertidoError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OrcamentoConvertidoError'
  }
}
