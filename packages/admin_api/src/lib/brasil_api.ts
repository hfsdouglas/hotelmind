export const BRASIL_API_BASE_URL = 'https://brasilapi.com.br/api'

export interface BrasilApiRequestOptions {
  /** Timeout per attempt (default 3000 ms). */
  timeout_ms?: number
  /** Extra attempts after the first, only for 5xx, timeout or network errors (default 1). */
  retries?: number
  /** Base wait before retry n: `backoff_ms * 2^n` (default 300 ms). */
  backoff_ms?: number
}

export type BrasilApiErrorKind = 'status' | 'timeout' | 'network'

/** Any BrasilAPI failure. `status` and `body` are set only for kind "status". */
export class BrasilApiError extends Error {
  constructor(
    readonly kind: BrasilApiErrorKind,
    readonly status: number | null = null,
    readonly body: unknown = null
  ) {
    super(
      kind === 'status'
        ? `BrasilAPI request failed with status ${status}.`
        : `BrasilAPI request failed: ${kind}.`
    )
    this.name = 'BrasilApiError'
  }
}

const DEFAULTS: Required<BrasilApiRequestOptions> = {
  timeout_ms: 3000,
  retries: 1,
  backoff_ms: 300,
}

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function is_retryable(error: unknown): boolean {
  if (!(error instanceof BrasilApiError)) return false
  return error.kind !== 'status' || (error.status ?? 0) >= 500
}

async function read_body(response: Response): Promise<unknown> {
  const text = await response.text().catch(() => '')
  if (text === '') return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * BrasilAPI transport over native fetch: owns the base URL, the timeout per
 * attempt and the retry with exponential backoff. Endpoint fetches and their
 * mapping live in `http/brasil_api/`.
 */
export class BrasilApiProvider {
  constructor(
    private readonly base_url: string = BRASIL_API_BASE_URL,
    private readonly defaults: BrasilApiRequestOptions = {}
  ) {}

  /** GET returning the parsed JSON body on 2xx; throws BrasilApiError. */
  async get<T>(
    path: string,
    options: BrasilApiRequestOptions = {}
  ): Promise<T> {
    const { timeout_ms, retries, backoff_ms } = {
      ...DEFAULTS,
      ...this.defaults,
      ...options,
    }
    const url = `${this.base_url}${path}`

    for (let attempt = 0; ; attempt++) {
      try {
        return await this.attempt<T>(url, timeout_ms)
      } catch (error) {
        if (attempt >= retries || !is_retryable(error)) throw error
        await wait(backoff_ms * 2 ** attempt)
      }
    }
  }

  private async attempt<T>(url: string, timeout_ms: number): Promise<T> {
    let response: Response
    try {
      response = await fetch(url, {
        method: 'GET',
        // BrasilAPI answers 403 to the default Node user agent on some endpoints
        headers: { accept: 'application/json', 'user-agent': 'SuiteSync/1.0' },
        signal: AbortSignal.timeout(timeout_ms),
      })
    } catch (error) {
      const timed_out =
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError')
      throw new BrasilApiError(timed_out ? 'timeout' : 'network')
    }

    if (!response.ok) {
      throw new BrasilApiError(
        'status',
        response.status,
        await read_body(response)
      )
    }
    try {
      return (await response.json()) as T
    } catch {
      throw new BrasilApiError('network')
    }
  }
}

export const brasil_api = new BrasilApiProvider()
