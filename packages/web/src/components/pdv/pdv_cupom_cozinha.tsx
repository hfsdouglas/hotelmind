import {
  ReceiptDivider,
  ReceiptPaper,
  ReceiptRow,
  ReceiptText,
} from '@hotelmind/ui'
import type { PdvComanda } from '@/types/pdv'
import { formatar_data_hora, operador_curto } from '@/util/pdv_conta'

/** Kitchen ticket: items and notes only, never values. */
export function PdvCupomCozinha({ comanda }: { comanda: PdvComanda }) {
  const { hospede } = comanda
  return (
    <ReceiptPaper aria-label="Prévia da via da cozinha">
      <div className="flex flex-col gap-0.5 text-center">
        <p className="text-xs font-semibold tracking-wide">
          VIA COZINHA · PRODUÇÃO
        </p>
        <p className="text-muted-foreground">
          {comanda.estacao_descricao.toUpperCase()} · PDV {comanda.pdv}
        </p>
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
          strong
        />
        <ReceiptText muted>
          {formatar_data_hora(comanda.aberta_em)} ·{' '}
          {operador_curto(comanda.operador.nome)}
        </ReceiptText>
        {hospede && (
          <ReceiptText>
            HÓSPEDE: {hospede.nome.toUpperCase()} (QTO {hospede.quarto})
          </ReceiptText>
        )}
      </div>
      <ReceiptDivider />
      <ReceiptText strong muted>
        QTD · ITEM PARA PREPARO
      </ReceiptText>
      <div className="flex flex-col gap-2 tabular-nums">
        {comanda.itens.map(item => (
          <div key={item.id} className="flex flex-col gap-0.5">
            <span className="font-semibold">
              {item.quantidade}x {item.nome_curto}
            </span>
            {item.adicionais.map(adicional => (
              <ReceiptText key={adicional.id} indent>
                ↳ + {adicional.nome}
              </ReceiptText>
            ))}
            {item.observacao && (
              <ReceiptText indent>↳ OBS: {item.observacao}</ReceiptText>
            )}
          </div>
        ))}
      </div>
      {comanda.observacoes && (
        <>
          <ReceiptDivider />
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-muted-foreground">
              OBSERVAÇÕES GERAIS:
            </span>
            <span>{comanda.observacoes}</span>
          </div>
        </>
      )}
      <ReceiptDivider />
      <div className="flex flex-col gap-0.5 text-center text-muted-foreground">
        <p className="font-semibold text-foreground">ORDEM DE PREPARO</p>
        <p>DOCUMENTO SEM VALORES</p>
      </div>
    </ReceiptPaper>
  )
}
