export class HolidayYearInvalidError extends Error {
  constructor() {
    super('Ano inválido.')
    this.name = 'HolidayYearInvalidError'
  }
}

export class HolidayServiceUnavailableError extends Error {
  constructor() {
    super('Serviço de consulta de feriados indisponível no momento.')
    this.name = 'HolidayServiceUnavailableError'
  }
}
