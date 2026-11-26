import { DiscountLimitExceededError } from '@/core/errors/discount_errors'

export const DISCOUNT_AUTHORIZATION_TTL_SECONDS = 5 * 60

export interface IDiscountTokenSigner {
  sign(
    claims: Record<string, unknown>,
    options: { expires_in_seconds: number }
  ): string
  verify(token: string): Record<string, unknown>
}

export interface IssueAuthorizationInput {
  hotel_id: string
  requester_id: string
  master_id: string
}

export class DiscountAuthorizationService {
  constructor(private readonly signer: IDiscountTokenSigner) {}

  issue(input: IssueAuthorizationInput): { token: string; expires_at: string } {
    const token = this.signer.sign(
      {
        hotel_id: input.hotel_id,
        requester_id: input.requester_id,
        master_id: input.master_id,
      },
      { expires_in_seconds: DISCOUNT_AUTHORIZATION_TTL_SECONDS }
    )
    const expires_at = new Date(
      Date.now() + DISCOUNT_AUTHORIZATION_TTL_SECONDS * 1000
    ).toISOString()
    return { token, expires_at }
  }

  validate(
    token: string,
    context: { hotel_id: string; requester_id: string }
  ): { master_id: string } {
    let claims: Record<string, unknown>
    try {
      claims = this.signer.verify(token)
    } catch {
      throw new DiscountLimitExceededError(
        'Autorização de desconto inválida ou expirada.'
      )
    }

    if (
      claims.hotel_id !== context.hotel_id ||
      claims.requester_id !== context.requester_id ||
      typeof claims.master_id !== 'string' ||
      !claims.master_id
    ) {
      throw new DiscountLimitExceededError(
        'Autorização de desconto inválida ou expirada.'
      )
    }

    return { master_id: claims.master_id }
  }
}
