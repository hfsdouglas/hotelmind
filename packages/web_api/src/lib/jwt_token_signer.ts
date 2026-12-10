import type { IDescontoTokenSigner } from '@/core/services/desconto_authorization_service'

interface JwtLike {
  sign(payload: Record<string, unknown>, options: { expiresIn: number }): string
  verify<T = Record<string, unknown>>(token: string): T
}

/** Adapter of the Fastify JWT infra to the discount authorization signer port. */
export class JwtTokenSigner implements IDescontoTokenSigner {
  constructor(private readonly jwt: JwtLike) {}

  sign(
    claims: Record<string, unknown>,
    options: { expires_in_seconds: number }
  ): string {
    return this.jwt.sign(claims, { expiresIn: options.expires_in_seconds })
  }

  verify(token: string): Record<string, unknown> {
    return this.jwt.verify<Record<string, unknown>>(token)
  }
}
