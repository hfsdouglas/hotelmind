export class NFSeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NFSeError'
  }
}
