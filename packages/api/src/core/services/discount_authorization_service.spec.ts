import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DiscountLimitExceededError } from '@/core/errors/discount_errors'
import { DiscountAuthorizationService } from './discount_authorization_service'

const SECRET = 'segredo-de-teste'

/** Fake signer (HMAC + exp based on Date.now) standing in for the JWT adapter. */
class FakeTokenSigner {
  last_expires_in_seconds: number | null = null

  sign(
    claims: Record<string, unknown>,
    options: { expires_in_seconds: number }
  ): string {
    this.last_expires_in_seconds = options.expires_in_seconds
    const body = Buffer.from(
      JSON.stringify({
        ...claims,
        exp: Date.now() + options.expires_in_seconds * 1000,
      })
    ).toString('base64url')
    const signature = createHmac('sha256', SECRET).update(body).digest('hex')
    return `${body}.${signature}`
  }

  verify(token: string): Record<string, unknown> {
    const [body, signature] = token.split('.')
    const expected = createHmac('sha256', SECRET).update(body).digest('hex')
    if (!body || signature !== expected) throw new Error('invalid signature')
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (claims.exp <= Date.now()) throw new Error('expired')
    return claims
  }
}

const CLAIMS = {
  hotel_id: 'hotel-a',
  requester_id: 'user-1',
  master_id: 'master-1',
}

describe('DiscountAuthorizationService', () => {
  let signer: FakeTokenSigner
  let service: DiscountAuthorizationService

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-26T12:00:00.000Z'))
    signer = new FakeTokenSigner()
    service = new DiscountAuthorizationService(signer)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('issues a token with a 5 minute TTL and its expiration instant', () => {
    const { token, expires_at } = service.issue(CLAIMS)

    expect(token).toEqual(expect.any(String))
    expect(signer.last_expires_in_seconds).toBe(300)
    expect(expires_at).toBe('2026-11-26T12:05:00.000Z')
  })

  it('embeds hotel_id, requester_id and master_id in the token claims', () => {
    const { token } = service.issue(CLAIMS)

    expect(signer.verify(token)).toMatchObject(CLAIMS)
  })

  it('accepts a valid token for the same hotel and requester and returns the master id', () => {
    const { token } = service.issue(CLAIMS)

    expect(
      service.validate(token, {
        hotel_id: 'hotel-a',
        requester_id: 'user-1',
      })
    ).toEqual({ master_id: 'master-1' })
  })

  it('rejects an expired token', () => {
    const { token } = service.issue(CLAIMS)
    vi.advanceTimersByTime(5 * 60 * 1000 + 1)

    expect(() =>
      service.validate(token, { hotel_id: 'hotel-a', requester_id: 'user-1' })
    ).toThrow(DiscountLimitExceededError)
  })

  it('still accepts the token just before it expires', () => {
    const { token } = service.issue(CLAIMS)
    vi.advanceTimersByTime(5 * 60 * 1000 - 1)

    expect(() =>
      service.validate(token, { hotel_id: 'hotel-a', requester_id: 'user-1' })
    ).not.toThrow()
  })

  it('rejects a tampered token', () => {
    const { token } = service.issue(CLAIMS)
    const [body, signature] = token.split('.')
    const tampered = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(body, 'base64url').toString()),
        master_id: 'outro-master',
      })
    ).toString('base64url')

    expect(() =>
      service.validate(`${tampered}.${signature}`, {
        hotel_id: 'hotel-a',
        requester_id: 'user-1',
      })
    ).toThrow(DiscountLimitExceededError)
  })

  it('rejects a garbage token', () => {
    expect(() =>
      service.validate('nao-e-um-token', {
        hotel_id: 'hotel-a',
        requester_id: 'user-1',
      })
    ).toThrow(DiscountLimitExceededError)
  })

  it('rejects a token issued for another hotel (tenant isolation)', () => {
    const { token } = service.issue(CLAIMS)

    expect(() =>
      service.validate(token, { hotel_id: 'hotel-b', requester_id: 'user-1' })
    ).toThrow(DiscountLimitExceededError)
  })

  it('rejects a token issued for another requester', () => {
    const { token } = service.issue(CLAIMS)

    expect(() =>
      service.validate(token, { hotel_id: 'hotel-a', requester_id: 'user-2' })
    ).toThrow(DiscountLimitExceededError)
  })
})
