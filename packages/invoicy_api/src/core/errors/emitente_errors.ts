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

export class EmitenteUnauthorizedError extends Error {
  constructor() {
    super('Credenciais inválidas.')
    this.name = 'EmitenteUnauthorizedError'
  }
}

export class EmitenteForbiddenError extends Error {
  constructor() {
    super('As chaves informadas não pertencem a este emitente.')
    this.name = 'EmitenteForbiddenError'
  }
}
