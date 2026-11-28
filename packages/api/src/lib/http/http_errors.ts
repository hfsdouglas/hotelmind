/** Non-2xx response; `body` is the parsed JSON (or text, or null). */
export class HttpStatusError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown
  ) {
    super(`HTTP request failed with status ${status}.`)
    this.name = 'HttpStatusError'
  }
}

export class HttpTimeoutError extends Error {
  constructor() {
    super('HTTP request timed out.')
    this.name = 'HttpTimeoutError'
  }
}

export class HttpNetworkError extends Error {
  constructor() {
    super('HTTP request failed: network error.')
    this.name = 'HttpNetworkError'
  }
}
