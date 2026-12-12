import {
  ReceiptDivider,
  ReceiptPaper,
  ReceiptRow,
  ReceiptSignature,
  ReceiptText,
} from '@hotelmind/ui'
import { formatar_brl } from '@/lib/reserva_format'
import type { PdvComanda } from '@/types/pdv'
import {
  formatar_data_hora,
  formatar_valor_cupom,
  operador_curto,
} from '@/util/pdv_conta'

/** Conference receipt (with values), no fiscal value. */
export function PdvCupomExtrato({ comanda }: { comanda: PdvComanda }) {
  const { hospede, conta, emitente } = comanda
  return (
    <ReceiptPaper aria-label="Prévia do extrato da comanda">
      <div className="flex flex-col gap-0.5">
        <ReceiptText align="center" strong>
          <span className="tracking-wide">
            {emitente.nome_fantasia.toUpperCase()}
          </span>
        </ReceiptText>
        <ReceiptText align="center" muted>
          {comanda.estacao_descricao.toUpperCase()} · PDV {comanda.pdv}
        </ReceiptText>
        <ReceiptText align="center" muted>
          CNPJ {emitente.cnpj}
        </ReceiptText>
      </div>
      <ReceiptDivider />
      <div className="flex flex-col gap-0.5">
        <ReceiptRow
          left={`COMANDA ${comanda.numero}`}
          right={
            comanda.mesa_identificacao
              ? `MESA ${comanda.mesa_identificacao}`
              : undefined
          }
        />
        <ReceiptText muted>
          {formatar_data_hora(comanda.aberta_em)} ·{' '}
          {operador_curto(comanda.operador.nome)}
        </ReceiptText>
        {hospede && (
          <>
            <ReceiptText>
              HÓSPEDE: {hospede.nome.toUpperCase()} (QTO {hospede.quarto})
            </ReceiptText>
            <ReceiptText muted>RESERVA: {hospede.reserva_numero}</ReceiptText>
          </>
        )}
      </div>
      <ReceiptDivider />
      <ReceiptRow left="QTD ITEM" right="VALOR" strong muted />
      <div className="flex flex-col gap-1.5 tabular-nums">
        {comanda.itens.map(item => (
          <div key={item.id} className="flex flex-col">
            <ReceiptRow
              left={`${item.quantidade}x ${item.nome_curto}`}
              right={formatar_valor_cupom(item.subtotal)}
            />
            {item.adicionais.map(adicional => (
              <ReceiptText key={adicional.id} indent muted>
                ↳ + {adicional.nome}
              </ReceiptText>
            ))}
            {item.observacao && (
              <ReceiptText indent muted>
                ↳ Obs: {item.observacao}
              </ReceiptText>
            )}
          </div>
        ))}
      </div>
      <ReceiptDivider />
      <div className="flex flex-col gap-1 tabular-nums">
        <ReceiptRow left="SUBTOTAL" right={formatar_brl(conta.subtotal)} />
        <ReceiptRow
          left={`TAXA SERVIÇO (${conta.taxa_servico_percentual}%)`}
          right={formatar_brl(conta.taxa_servico)}
        />
        <div className="border-t border-dashed border-input/50 pt-1 text-xs">
          <ReceiptRow left="TOTAL" right={formatar_brl(conta.total)} strong />
        </div>
      </div>
      <ReceiptDivider />
      {hospede && (
        <>
          <ReceiptSignature
            label="ASSINATURA DO HÓSPEDE"
            caption={`${hospede.nome.toUpperCase()} · QTO ${hospede.quarto}`}
          />
          <ReceiptDivider />
        </>
      )}
      <div className="flex flex-col gap-0.5 text-center text-muted-foreground">
        <p className="font-semibold text-foreground">CONFERÊNCIA DE CONTA</p>
        {hospede && <p>ACERTO NO CHECK-OUT</p>}
        <p>DOCUMENTO SEM VALOR FISCAL</p>
      </div>
    </ReceiptPaper>
  )
}
