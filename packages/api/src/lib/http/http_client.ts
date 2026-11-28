export interface HttpRequestOptions {
  /** Timeout per attempt (default 3000 ms). */
  timeout_ms?: number
  /** Extra attempts after the first, only for 5xx, timeout or network errors (default 1). */
  retries?: number
  /** Base wait before retry n: `backoff_ms * 2^n` (default 300 ms). */
  backoff_ms?: number
  headers?: Record<string, string>
}

/** Generic HTTP transport for external integrations. */
export interface IHttpClient {
  /**
   * GET returning the parsed JSON body on 2xx. Throws HttpStatusError,
   * HttpTimeoutError or HttpNetworkError (`lib/http/http_errors`).
   */
  get<T>(url: string, options?: HttpRequestOptions): Promise<T>
}
