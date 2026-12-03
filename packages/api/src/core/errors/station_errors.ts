export class StationNotFoundError extends Error {
  constructor() {
    super('Estação não encontrada.')
    this.name = 'StationNotFoundError'
  }
}

export class StationValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'StationValidationError'
  }
}

export class StationConflictError extends Error {
  constructor() {
    super('Já existe uma estação com esta descrição.')
    this.name = 'StationConflictError'
  }
}

export class StationHasTablesError extends Error {
  constructor(readonly table_count: number) {
    super(
      `A estação possui ${table_count} mesa(s). Remova as mesas do mapa ou desative a estação.`
    )
    this.name = 'StationHasTablesError'
  }
}
