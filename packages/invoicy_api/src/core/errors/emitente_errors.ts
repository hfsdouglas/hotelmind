export class EmitenteConflictError extends Error {
  constructor() {
    super('Já existe um emitente cadastrado.')
    this.name = 'EmitenteConflictError'
  }
}
