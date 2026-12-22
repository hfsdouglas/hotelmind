export class NfseConflictError extends Error {
  constructor(
    readonly serie: number,
    readonly n_dps: number
  ) {
    super(
      `Já existe uma NFS-e com a série ${serie} e o número de DPS ${n_dps}.`
    )
    this.name = 'NfseConflictError'
  }
}

export class NfseNotFoundError extends Error {
  constructor() {
    super('NFS-e não encontrada.')
    this.name = 'NfseNotFoundError'
  }
}

export class NfseNotEditableError extends Error {
  constructor(readonly status: string) {
    super(`NFS-e com status "${status}" não pode ser editada.`)
    this.name = 'NfseNotEditableError'
  }
}

export class NfseNotAuthorizedError extends Error {
  constructor(readonly status: string) {
    super(`NFS-e com status "${status}" não tem DANFSe: só nota autorizada.`)
    this.name = 'NfseNotAuthorizedError'
  }
}

export class NfseXmlNotFoundError extends Error {
  constructor() {
    super('NFS-e sem XML salvo: não é possível gerar o DANFSe.')
    this.name = 'NfseXmlNotFoundError'
  }
}

export class NfseAlreadyAuthorizedError extends Error {
  constructor() {
    super('NFS-e já autorizada: use o download do XML ou do PDF oficial.')
    this.name = 'NfseAlreadyAuthorizedError'
  }
}

export class NfseMensagemNotFoundError extends Error {
  constructor() {
    super('Mensagem da NFS-e não encontrada.')
    this.name = 'NfseMensagemNotFoundError'
  }
}
