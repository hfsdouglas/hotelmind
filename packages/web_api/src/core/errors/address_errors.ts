export class AddressValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AddressValidationError'
  }
}
