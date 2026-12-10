export class HospedeNotFoundError extends Error {
  constructor() {
    super('Hóspede não encontrado.')
    this.name = 'HospedeNotFoundError'
  }
}

export class HospedeValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'HospedeValidationError'
  }
}

export class HospedeDocumentConflictError extends Error {
  constructor() {
    super('Já existe hóspede com este documento.')
    this.name = 'HospedeDocumentConflictError'
  }
}

export class VinculoHospedeedToReservationsError extends Error {
  constructor(readonly reservation_count: number) {
    super(
      `Hóspede vinculado a ${reservation_count} reserva(s); não pode ser excluído.`
    )
    this.name = 'VinculoHospedeedToReservationsError'
  }
}

export class VinculoHospedeedToQuotesError extends Error {
  constructor(readonly quote_count: number) {
    super(
      `Hóspede vinculado a ${quote_count} orçamento(s); não pode ser excluído.`
    )
    this.name = 'VinculoHospedeedToQuotesError'
  }
}
