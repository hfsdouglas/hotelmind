export class GuestNotFoundError extends Error {
  constructor() {
    super('Hóspede não encontrado.')
    this.name = 'GuestNotFoundError'
  }
}

export class GuestValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GuestValidationError'
  }
}

export class GuestDocumentConflictError extends Error {
  constructor() {
    super('Já existe hóspede com este documento.')
    this.name = 'GuestDocumentConflictError'
  }
}

export class GuestLinkedToReservationsError extends Error {
  constructor(readonly reservation_count: number) {
    super(
      `Hóspede vinculado a ${reservation_count} reserva(s); não pode ser excluído.`
    )
    this.name = 'GuestLinkedToReservationsError'
  }
}

export class GuestLinkedToQuotesError extends Error {
  constructor(readonly quote_count: number) {
    super(
      `Hóspede vinculado a ${quote_count} orçamento(s); não pode ser excluído.`
    )
    this.name = 'GuestLinkedToQuotesError'
  }
}
