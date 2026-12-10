import { LimiteDescontoExceededError } from '@/core/errors/desconto_errors'

export const DESCONTO_AUTHORIZATION_TTL_SECONDS = 5 * 60

export interface IDescontoTokenSigner {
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

export class DescontoAuthorizationService {
  constructor(private readonly signer: IDescontoTokenSigner) {}

  issue(input: IssueAuthorizationInput): { token: string; expira_em: string } {
    const token = this.signer.sign(
      {
        hotel_id: input.hotel_id,
        requester_id: input.requester_id,
        master_id: input.master_id,
      },
      { expires_in_seconds: DESCONTO_AUTHORIZATION_TTL_SECONDS }
    )
    const expira_em = new Date(
      Date.now() + DESCONTO_AUTHORIZATION_TTL_SECONDS * 1000
    ).toISOString()
    return { token, expira_em }
  }

  validate(
    token: string,
    context: { hotel_id: string; requester_id: string }
  ): { master_id: string } {
    let claims: Record<string, unknown>
    try {
      claims = this.signer.verify(token)
    } catch {
      throw new LimiteDescontoExceededError(
        'Autorização de desconto inválida ou expirada.'
      )
    }

    if (
      claims.hotel_id !== context.hotel_id ||
      claims.requester_id !== context.requester_id ||
      typeof claims.master_id !== 'string' ||
      !claims.master_id
    ) {
      throw new LimiteDescontoExceededError(
        'Autorização de desconto inválida ou expirada.'
      )
    }

    return { master_id: claims.master_id }
  }
}
