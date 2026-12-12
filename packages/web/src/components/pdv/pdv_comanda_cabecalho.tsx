import {
  Badge,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { BedDouble, Users, Utensils } from 'lucide-react'
import { usePdvOperadores } from '@/hooks/use_pdv_comanda'
import type { PdvComanda } from '@/types/pdv'
import { formatar_hora } from '@/util/pdv_conta'
import { PDV_PILL } from '@/util/pdv_estilos'
import { PdvHospedeSituacaoBadge } from './pdv_hospede_situacao_badge'

interface PdvComandaCabecalhoProps {
  comanda: PdvComanda
  onOperadorChange: (operador_id: string) => void
  onVerHospedes: () => void
}

export function PdvComandaCabecalho({
  comanda,
  onOperadorChange,
  onVerHospedes,
}: PdvComandaCabecalhoProps) {
  const { data: operadores = [] } = usePdvOperadores()
  const { hospede } = comanda

  return (
    <section
      aria-label="Dados da reserva e do hóspede"
      className="flex flex-col gap-2.5 rounded-md border border-border/70 bg-card p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary-text"
          >
            <BedDouble className="size-4" />
          </div>
          <div>
            {hospede ? (
              <>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onVerHospedes}
                    title="Ver demais hóspedes do quarto"
                    className="inline-flex items-center gap-1.5 text-headline-md transition-colors hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{hospede.nome}</span>
                    <Users className="size-3.5" aria-hidden="true" />
                  </button>
                  <span className="text-body-sm tabular-nums text-muted-foreground">
                    {hospede.reserva_numero}
                  </span>
                </div>
                <p className="text-body-sm text-muted-foreground">
                  Quarto {hospede.quarto} · {hospede.categoria_quarto}
                </p>
              </>
            ) : (
              <>
                <h1 className="text-headline-md">Consumo avulso</h1>
                <p className="text-body-sm text-muted-foreground">
                  Comanda sem hóspede vinculado
                </p>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {comanda.mesa_identificacao && (
            <Badge variant="secondary" className={PDV_PILL}>
              <Utensils className="size-3.5" aria-hidden="true" />
              Mesa {comanda.mesa_identificacao}
            </Badge>
          )}
          {hospede && <PdvHospedeSituacaoBadge situacao={hospede.situacao} />}
        </div>
      </div>

      <div className="grid grid-cols-3 items-start gap-3 border-t border-border/70 pt-2.5">
        <div>
          <p className="mb-1 text-[11px] text-muted-foreground">Estação</p>
          <div className="flex h-8 items-center">
            <p className="text-body-md font-medium">
              {comanda.estacao_descricao}
            </p>
          </div>
        </div>
        <div>
          <p className="mb-1 text-[11px] text-muted-foreground">
            Horário de abertura
          </p>
          <div className="flex h-8 items-center">
            <p className="text-body-md font-medium tabular-nums">
              {formatar_hora(comanda.aberta_em)}
            </p>
          </div>
        </div>
        <div>
          <Label
            htmlFor="pdv-operador"
            className="mb-0.5 block text-[11px] text-muted-foreground"
          >
            Usuário
          </Label>
          <Select
            value={comanda.operador.id}
            onValueChange={onOperadorChange}
            disabled={comanda.status !== 'aberta'}
          >
            <SelectTrigger id="pdv-operador" className="h-8 text-body-md">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {operadores.map(operador => (
                <SelectItem key={operador.id} value={operador.id}>
                  {operador.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  )
}
