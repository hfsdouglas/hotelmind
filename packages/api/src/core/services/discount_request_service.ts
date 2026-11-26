import type {
  DailyDiscountInput,
  DiscountType,
  GeneralDiscountInput,
} from '@hotelmind/contracts'
import { DiscountLimitExceededError } from '@/core/errors/discount_errors'
import { PetsNotAcceptedError } from '@/core/errors/pets_errors'
import type { HotelConfiguracaoRepository } from '@/core/repositories/hotels/hotel_configuracao_repository'
import type { DiscountAuthorizationService } from '@/core/services/discount_authorization_service'
import {
  type DiscountCalculationResult,
  DiscountService,
} from '@/core/services/discount_service'
import type { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'

/** Optional collaborators of quote/reservation use cases (spec 042). */
export interface DiscountDeps {
  hotel_configuration_repo: HotelConfiguracaoRepository
  resolve_policy: ResolveDiscountPolicyUseCase
  authorization_service: DiscountAuthorizationService
}

export interface ApplyDiscountInput {
  hotel_id: string
  user_id?: string | null
  nights: { data: string; valor_diaria: string }[]
  daily_discounts?: DailyDiscountInput[] | null
  general_discount?: GeneralDiscountInput | null
  discount_authorization_token?: string | null
}

export interface ApplyDiscountResult {
  calculation: DiscountCalculationResult
  discount_type: DiscountType | null
  discount_value: number | null
  discount_authorized_by_id: string | null
}

function to_cents(percentage: number): number {
  return Math.round(percentage * 100)
}

/**
 * Applies the per-night / general discount server-side and enforces the
 * effective discount limit of the requesting user (token of a master user
 * required above the limit). Without `deps` only the pricing is applied.
 */
export class DiscountRequestService {
  constructor(
    private readonly deps?: DiscountDeps,
    private readonly discount_service: DiscountService = new DiscountService()
  ) {}

  async validate_pets(
    hotel_id: string,
    quantidade_pets: number | undefined | null
  ): Promise<void> {
    if (!this.deps || !quantidade_pets || quantidade_pets <= 0) return
    const config =
      await this.deps.hotel_configuration_repo.findByHotelId(hotel_id)
    if (!config?.aceita_pets) throw new PetsNotAcceptedError()
  }

  async apply(input: ApplyDiscountInput): Promise<ApplyDiscountResult> {
    const calculation = this.discount_service.calculate({
      nights: input.nights.map(n => ({
        data: n.data,
        gross_value: n.valor_diaria,
      })),
      daily_discounts: input.daily_discounts,
      general_discount: input.general_discount,
    })

    const discount_authorized_by_id = await this.require_authorization(
      input,
      calculation.effective_maximum_percentage
    )

    const general = input.general_discount ?? null
    return {
      calculation,
      discount_type: general?.type ?? null,
      discount_value: general?.value ?? null,
      discount_authorized_by_id,
    }
  }

  private async require_authorization(
    input: ApplyDiscountInput,
    effective_percentage: number
  ): Promise<string | null> {
    if (!this.deps || effective_percentage <= 0) return null

    const { hotel_id, user_id } = input
    const policy = user_id
      ? await this.deps.resolve_policy.execute({ hotel_id, user_id })
      : { master: false, unlimited_discount: false, discount_limit: 0 }

    if (
      policy.unlimited_discount ||
      to_cents(effective_percentage) <= to_cents(policy.discount_limit)
    ) {
      return null
    }

    if (!user_id || !input.discount_authorization_token) {
      throw new DiscountLimitExceededError()
    }

    const { master_id } = this.deps.authorization_service.validate(
      input.discount_authorization_token,
      { hotel_id, requester_id: user_id }
    )

    // The authorizing user must still be a master of this hotel.
    const master_policy = await this.deps.resolve_policy.execute({
      hotel_id,
      user_id: master_id,
    })
    if (!master_policy.master) throw new DiscountLimitExceededError()

    return master_id
  }
}
