import type { HttpRequestOptions, IHttpClient } from './http_client'
import {
  HttpNetworkError,
  HttpStatusError,
  HttpTimeoutError,
} from './http_errors'

const DEFAULTS = {
  timeout_ms: 3000,
  retries: 1,
  backoff_ms: 300,
} as const

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function is_retryable(error: unknown): boolean {
  if (error instanceof HttpStatusError) return error.status >= 500
  return error instanceof HttpTimeoutError || error instanceof HttpNetworkError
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

/** IHttpClient over native fetch: timeout per attempt, retry with exponential backoff. */
export class FetchHttpClient implements IHttpClient {
  constructor(private readonly defaults: HttpRequestOptions = {}) {}

  async get<T>(url: string, options: HttpRequestOptions = {}): Promise<T> {
    const timeout_ms =
      options.timeout_ms ?? this.defaults.timeout_ms ?? DEFAULTS.timeout_ms
    const retries = options.retries ?? this.defaults.retries ?? DEFAULTS.retries
    const backoff_ms =
      options.backoff_ms ?? this.defaults.backoff_ms ?? DEFAULTS.backoff_ms
    const headers = { ...this.defaults.headers, ...options.headers }

    for (let attempt = 0; ; attempt++) {
      try {
        return await this.attempt<T>(url, timeout_ms, headers)
      } catch (error) {
        if (attempt >= retries || !is_retryable(error)) throw error
        await wait(backoff_ms * 2 ** attempt)
      }
    }
  }

  private async attempt<T>(
    url: string,
    timeout_ms: number,
    headers: Record<string, string>
  ): Promise<T> {
    let response: Response
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: { accept: 'application/json', ...headers },
        signal: AbortSignal.timeout(timeout_ms),
      })
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError')
      ) {
        throw new HttpTimeoutError()
      }
      throw new HttpNetworkError()
    }

    if (!response.ok) {
      throw new HttpStatusError(response.status, await read_body(response))
    }
    try {
      return (await response.json()) as T
    } catch {
      throw new HttpNetworkError()
    }
  }
}
