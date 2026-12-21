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

export class NfceXmlNotFoundError extends Error {
  constructor() {
    super('NFC-e sem XML salvo: não é possível gerar o DANFE.')
    this.name = 'NfceXmlNotFoundError'
  }
}

export class NfceAlreadyAuthorizedError extends Error {
  constructor() {
    super('NFC-e já autorizada: use o download do XML ou do PDF oficial.')
    this.name = 'NfceAlreadyAuthorizedError'
  }
}

export class NfceMensagemNotFoundError extends Error {
  constructor() {
    super('Mensagem da NFC-e não encontrada.')
    this.name = 'NfceMensagemNotFoundError'
  }
}
