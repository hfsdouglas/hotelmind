export class PetsNotAcceptedError extends Error {
  readonly code = 'PETS_NOT_ACCEPTED'

  constructor(message = 'Este hotel não aceita pets.') {
    super(message)
    this.name = 'PetsNotAcceptedError'
  }
}
