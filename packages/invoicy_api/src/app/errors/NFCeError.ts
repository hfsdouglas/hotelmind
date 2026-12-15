export class NFCeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NFCeError'
  }
}
