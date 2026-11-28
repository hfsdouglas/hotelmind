import type { IHttpClient } from '@/lib/http/http_client'

export const BRASIL_API_BASE_URL = 'https://brasilapi.com.br/api'

/**
 * BrasilAPI transport: owns the base URL. Each endpoint is mapped by its own
 * adapter (e.g. BrasilApiCepProvider) on top of the generic `get<T>(path)`.
 * Errors from `lib/http` propagate unchanged.
 */
export class BrasilApiClient {
  constructor(
    private readonly http: IHttpClient,
    private readonly base_url: string = BRASIL_API_BASE_URL
  ) {}

  get<T>(path: string): Promise<T> {
    return this.http.get<T>(`${this.base_url}${path}`)
  }
}
