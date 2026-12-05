export class UserConflictError extends Error {
  readonly code = 'USER_CONFLICT'

  constructor() {
    super('E-mail, CPF ou celular já cadastrado.')
    this.name = 'UserConflictError'
  }
}
