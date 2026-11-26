import { Tag } from 'lucide-react'
import { DailyRatesGrid } from '@/components/reservas/daily_rates_grid'
import { DiscountLimitModal } from '@/components/reservas/discount_limit_modal'
import { GeneralDiscountField } from '@/components/reservas/general_discount_field'
import type { useDiscountControl } from '@/hooks/use_discount_control'

interface DailyDiscountSectionProps {
  control: ReturnType<typeof useDiscountControl>
  coupon: string
  onChangeCoupon: (coupon: string) => void
}

function format_currency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

/**
 * "Diárias" section shared by the reservation and quote forms: nightly grid,
 * general discount + coupon and the master authorization modal that opens when
 * focus leaves the discount inputs above the user's limit.
 */
export function DailyDiscountSection({
  control,
  coupon,
  onChangeCoupon,
}: DailyDiscountSectionProps) {
  const { discount } = control

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <Tag className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Diárias</h2>
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: blur-out detection of the discount inputs */}
      <div
        className="space-y-4"
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            control.checkLimit()
          }
        }}
      >
        <DailyRatesGrid
          rows={discount.rows}
          onChangeDiscount={discount.setDailyDiscount}
        />
        <GeneralDiscountField
          type={discount.general_discount.type}
          value={discount.general_discount.value}
          onChangeType={discount.toggleGeneralType}
          onChangeValue={discount.setGeneralDiscount}
          coupon={coupon}
          onChangeCoupon={onChangeCoupon}
          disabled={discount.rows.length === 0}
          error={discount.general_error}
        />
      </div>
      {discount.rows.length > 0 && (
        <p className="text-right text-sm text-muted-foreground">
          Total líquido:{' '}
          <strong className="text-foreground">
            {format_currency(discount.net_total)}
          </strong>
        </p>
      )}

      <DiscountLimitModal
        open={control.modal.open}
        limit={control.modal.limit}
        discount={control.modal.discount}
        onConfirm={control.confirmAuthorization}
        onCancel={control.cancelAuthorization}
      />
    </section>
  )
}
