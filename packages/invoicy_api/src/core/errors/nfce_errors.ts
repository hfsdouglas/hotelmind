export class NfceNotFoundError extends Error {
  constructor() {
    super('NFC-e não encontrada.')
    this.name = 'NfceNotFoundError'
  }
}

export class NfceNotEditableError extends Error {
  constructor(readonly status: string) {
    super(`NFC-e com status "${status}" não pode ser editada.`)
    this.name = 'NfceNotEditableError'
  }
}

export class NfceNotAuthorizedError extends Error {
  constructor(readonly status: string) {
    super(`NFC-e com status "${status}" não tem DANFE: só nota autorizada.`)
    this.name = 'NfceNotAuthorizedError'
  }
}
