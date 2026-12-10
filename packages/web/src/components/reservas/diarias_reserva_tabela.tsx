import { formatar_brl, formatar_data } from '@/lib/reserva_format'
import type {
  DescontoGeralCalendario,
  DiariaCalendario,
} from '@/types/calendario_reserva'

interface DiariasReservaTabelaProps {
  diarias: DiariaCalendario[]
  valor_desconto_total: number
  desconto_geral: DescontoGeralCalendario | null
  valor_total: number
}

function formatar_percentual(valor: number): string {
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
}

function formatar_desconto_geral(desconto: DescontoGeralCalendario): string {
  return desconto.tipo === 'percentual'
    ? formatar_percentual(desconto.valor)
    : formatar_brl(desconto.valor)
}

export function DiariasReservaTabela({
  diarias,
  valor_desconto_total,
  desconto_geral,
  valor_total,
}: DiariasReservaTabelaProps) {
  if (diarias.length === 0) {
    return <p className="text-muted-foreground">Nenhuma diária registrada.</p>
  }

  return (
    <div className="text-sm">
      <ul className="divide-y divide-border rounded-lg border">
        {diarias.map(diaria => (
          <li
            key={diaria.data}
            className="flex items-center justify-between gap-4 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="font-medium text-foreground">
                Diária {formatar_data(diaria.data)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {diaria.tarifario_nome}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-0.5 tabular-nums">
              {diaria.pcdesconto > 0 && (
                <span className="text-xs text-muted-foreground line-through">
                  {formatar_brl(diaria.vlbruto)}
                </span>
              )}
              <span className="font-semibold text-foreground">
                {formatar_brl(diaria.vlliquido)}
              </span>
              {diaria.pcdesconto > 0 && (
                <span className="mt-0.5 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                  {formatar_percentual(diaria.pcdesconto)} de desconto
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      {valor_desconto_total > 0 && (
        <div className="mt-3 flex items-center justify-between px-1 text-xs text-muted-foreground tabular-nums">
          <span>
            Descontos
            {desconto_geral && (
              <> (geral: {formatar_desconto_geral(desconto_geral)})</>
            )}
          </span>
          <span>- {formatar_brl(valor_desconto_total)}</span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between rounded-lg bg-primary/10 px-4 py-3">
        <span className="text-sm font-medium text-foreground">
          Valor total da hospedagem
        </span>
        <span className="text-xl font-bold text-primary tabular-nums">
          {formatar_brl(valor_total)}
        </span>
      </div>
    </div>
  )
}
