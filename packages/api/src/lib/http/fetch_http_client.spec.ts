import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FetchHttpClient } from './fetch_http_client'
import {
  HttpNetworkError,
  HttpStatusError,
  HttpTimeoutError,
} from './http_errors'

const URL_GENERICA = 'https://api.exemplo.test/recursos/42'

function json_response(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function timeout_error() {
  return new DOMException(
    'The operation was aborted due to timeout',
    'TimeoutError'
  )
}

describe('FetchHttpClient', () => {
  let fetch_mock: ReturnType<typeof vi.fn<typeof fetch>>

  beforeEach(() => {
    vi.useFakeTimers()
    fetch_mock = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetch_mock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  /** Runs `get` while advancing fake timers through every backoff wait. */
  async function run_get(client: FetchHttpClient, options?: object) {
    const settled = client.get(URL_GENERICA, options).then(
      value => ({ ok: true as const, value }),
      error => ({ ok: false as const, error })
    )
    await vi.runAllTimersAsync()
    return settled
  }

  it('returns the parsed JSON body on 2xx (CA16)', async () => {
    fetch_mock.mockResolvedValue(json_response(200, { id: 42, nome: 'x' }))

    const result = await run_get(new FetchHttpClient())

    expect(result).toStrictEqual({ ok: true, value: { id: 42, nome: 'x' } })
    expect(fetch_mock).toHaveBeenCalledTimes(1)
    const [url, init] = fetch_mock.mock.calls[0]
    expect(String(url)).toBe(URL_GENERICA)
    expect(init?.method ?? 'GET').toBe('GET')
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('forwards custom headers', async () => {
    fetch_mock.mockResolvedValue(json_response(200, {}))

    await run_get(new FetchHttpClient(), { headers: { 'x-teste': 'sim' } })

    const [, init] = fetch_mock.mock.calls[0]
    expect(new Headers(init?.headers).get('x-teste')).toBe('sim')
  })

  describe('4xx', () => {
    it.each([
      [400],
      [404],
      [422],
    ])('throws HttpStatusError with status %i and body, without retrying', async status => {
      fetch_mock.mockResolvedValue(json_response(status, { message: 'erro' }))

      const result = await run_get(new FetchHttpClient(), { retries: 3 })

      expect(fetch_mock).toHaveBeenCalledTimes(1)
      expect(result.ok).toBe(false)
      const error = !result.ok && result.error
      expect(error).toBeInstanceOf(HttpStatusError)
      expect(error).toMatchObject({ status, body: { message: 'erro' } })
    })
  })

  describe('retries (default 1 retry)', () => {
    it.each([
      [500],
      [503],
    ])('retries a %i once and then throws HttpStatusError', async status => {
      fetch_mock.mockImplementation(() =>
        Promise.resolve(json_response(status, {}))
      )

      const result = await run_get(new FetchHttpClient())

      expect(fetch_mock).toHaveBeenCalledTimes(2)
      expect(!result.ok && result.error).toBeInstanceOf(HttpStatusError)
      expect(!result.ok && result.error).toMatchObject({ status })
    })

    it('retries a timeout once and then throws HttpTimeoutError', async () => {
      fetch_mock.mockImplementation(() => Promise.reject(timeout_error()))

      const result = await run_get(new FetchHttpClient())

      expect(fetch_mock).toHaveBeenCalledTimes(2)
      expect(!result.ok && result.error).toBeInstanceOf(HttpTimeoutError)
    })

    it('retries a network error once and then throws HttpNetworkError', async () => {
      fetch_mock.mockImplementation(() =>
        Promise.reject(new TypeError('fetch failed'))
      )

      const result = await run_get(new FetchHttpClient())

      expect(fetch_mock).toHaveBeenCalledTimes(2)
      expect(!result.ok && result.error).toBeInstanceOf(HttpNetworkError)
    })

    it('returns the body when the retry succeeds', async () => {
      fetch_mock
        .mockResolvedValueOnce(json_response(503, {}))
        .mockResolvedValueOnce(json_response(200, { ok: true }))

      const result = await run_get(new FetchHttpClient())

      expect(result).toStrictEqual({ ok: true, value: { ok: true } })
    })

    it('honors retries: 0 (single attempt)', async () => {
      fetch_mock.mockImplementation(() =>
        Promise.resolve(json_response(500, {}))
      )

      await run_get(new FetchHttpClient(), { retries: 0 })

      expect(fetch_mock).toHaveBeenCalledTimes(1)
    })

    it('honors retries from the constructor defaults', async () => {
      fetch_mock.mockImplementation(() =>
        Promise.resolve(json_response(500, {}))
      )

      await run_get(new FetchHttpClient({ retries: 2 }))

      expect(fetch_mock).toHaveBeenCalledTimes(3)
    })
  })

  describe('backoff (backoff_ms * 2^n)', () => {
    it('waits 300 ms by default before the retry', async () => {
      fetch_mock
        .mockResolvedValueOnce(json_response(500, {}))
        .mockResolvedValueOnce(json_response(200, {}))

      const promise = new FetchHttpClient().get(URL_GENERICA)
      await vi.advanceTimersByTimeAsync(299)
      expect(fetch_mock).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(1)
      expect(fetch_mock).toHaveBeenCalledTimes(2)
      await expect(promise).resolves.toEqual({})
    })

    it('doubles the wait on each retry', async () => {
      fetch_mock.mockImplementation(() =>
        Promise.resolve(json_response(503, {}))
      )

      const promise = new FetchHttpClient()
        .get(URL_GENERICA, { retries: 2, backoff_ms: 100 })
        .catch(error => error)
      await vi.advanceTimersByTimeAsync(0)
      expect(fetch_mock).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(100)
      expect(fetch_mock).toHaveBeenCalledTimes(2)

      await vi.advanceTimersByTimeAsync(199)
      expect(fetch_mock).toHaveBeenCalledTimes(2)

      await vi.advanceTimersByTimeAsync(1)
      expect(fetch_mock).toHaveBeenCalledTimes(3)
      expect(await promise).toBeInstanceOf(HttpStatusError)
    })
  })

  describe('timeout', () => {
    it('uses a 3000 ms timeout per attempt by default', async () => {
      const timeout_spy = vi.spyOn(AbortSignal, 'timeout')
      fetch_mock.mockResolvedValue(json_response(200, {}))

      await run_get(new FetchHttpClient())

      expect(timeout_spy).toHaveBeenCalledWith(3000)
    })

    it('lets a per-call timeout_ms override the default', async () => {
      const timeout_spy = vi.spyOn(AbortSignal, 'timeout')
      fetch_mock.mockResolvedValue(json_response(200, {}))

      await run_get(new FetchHttpClient({ timeout_ms: 5000 }), {
        timeout_ms: 1500,
      })

      expect(timeout_spy).toHaveBeenCalledWith(1500)
      expect(timeout_spy).not.toHaveBeenCalledWith(5000)
    })
  })
})
