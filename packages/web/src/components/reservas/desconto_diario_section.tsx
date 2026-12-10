import { Tag } from 'lucide-react'
import { DescontoGeralField } from '@/components/reservas/desconto_geral_field'
import { DiariasGrid } from '@/components/reservas/diarias_grid'
import { LimiteDescontoModal } from '@/components/reservas/limite_desconto_modal'
import type { useDescontoControl } from '@/hooks/use_desconto_control'

interface DescontoDiarioSectionProps {
  control: ReturnType<typeof useDescontoControl>
  cupom: string
  onChangeCupom: (cupom: string) => void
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
export function DescontoDiarioSection({
  control,
  cupom,
  onChangeCupom,
}: DescontoDiarioSectionProps) {
  const { desconto } = control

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
        <DiariasGrid
          rows={desconto.rows}
          onChangeDesconto={desconto.setDescontoDiario}
        />
        <DescontoGeralField
          type={desconto.desconto_geral.tipo}
          value={desconto.desconto_geral.valor}
          onChangeType={desconto.toggleTipoGeral}
          onChangeValue={desconto.setDescontoGeral}
          cupom={cupom}
          onChangeCupom={onChangeCupom}
          disabled={desconto.rows.length === 0}
          error={desconto.erro_geral}
        />
      </div>
      {desconto.rows.length > 0 && (
        <p className="text-right text-sm text-muted-foreground">
          Total líquido:{' '}
          <strong className="text-foreground">
            {format_currency(desconto.total_liquido)}
          </strong>
        </p>
      )}

      <LimiteDescontoModal
        open={control.modal.open}
        limit={control.modal.limit}
        desconto={control.modal.desconto}
        onConfirm={control.confirmAuthorization}
        onCancel={control.cancelAuthorization}
      />
    </section>
  )
}
