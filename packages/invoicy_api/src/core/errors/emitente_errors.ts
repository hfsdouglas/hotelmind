export class EmitenteConflictError extends Error {
  constructor() {
    super('Já existe um emitente cadastrado.')
    this.name = 'EmitenteConflictError'
  }
}

export class EmitenteNotFoundError extends Error {
  constructor() {
    super('Emitente não encontrado.')
    this.name = 'EmitenteNotFoundError'
  }
}
