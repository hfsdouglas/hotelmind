import {
  ReceiptDivider,
  ReceiptPaper,
  ReceiptQrCode,
  ReceiptRow,
  ReceiptText,
} from '@hotelmind/ui'
import type { PdvComanda } from '@/types/pdv'
import {
  formatar_chave_acesso,
  formatar_data_hora_simples,
  formatar_valor_cupom,
} from '@/util/pdv_conta'

/** DANFE NFC-e preview (auxiliary document of the consumer invoice). */
export function PdvCupomNfce({ comanda }: { comanda: PdvComanda }) {
  const { nfce, conta, emitente, hospede } = comanda
  const quantidade_total = comanda.itens.reduce(
    (soma, item) => soma + item.quantidade,
    0
  )
  const chave = nfce.chave_acesso
    ? formatar_chave_acesso(nfce.chave_acesso)
    : ''
  const chave_linhas = [chave.slice(0, 24), chave.slice(25)]

  return (
    <ReceiptPaper aria-label="Prévia do DANFE NFC-e" density="compact">
      <div className="flex flex-col gap-0.5 text-center">
        <p className="text-[11px] font-semibold tracking-wide">
          {emitente.razao_social.toUpperCase()}
        </p>
        <p className="text-muted-foreground">
          CNPJ {emitente.cnpj} · IE {emitente.inscricao_estadual}
        </p>
        <p className="text-muted-foreground">
          {emitente.endereco.toUpperCase()}
        </p>
        <p className="pt-0.5 font-semibold">DANFE NFC-e · Documento Auxiliar</p>
      </div>
      <ReceiptDivider />
      <ReceiptRow left="CÓD DESCRIÇÃO" right="TOTAL" strong muted />
      <div className="flex flex-col gap-1 tabular-nums">
        {comanda.itens.map(item => (
          <div key={item.id} className="flex flex-col">
            <ReceiptRow
              left={`${item.codigo} ${item.nome_curto}`}
              right={formatar_valor_cupom(item.subtotal)}
            />
            <ReceiptText muted>
              <span className="pl-2">
                {item.quantidade} UN x{' '}
                {formatar_valor_cupom(item.preco_unitario)}
              </span>
            </ReceiptText>
          </div>
        ))}
      </div>
      <ReceiptDivider />
      <div className="flex flex-col gap-1 tabular-nums">
        <ReceiptRow left="QTD. TOTAL DE ITENS" right={quantidade_total} />
        <ReceiptRow
          left="VALOR TOTAL R$"
          right={formatar_valor_cupom(conta.subtotal)}
        />
        <ReceiptRow
          left={`TAXA SERVIÇO (${conta.taxa_servico_percentual}%)`}
          right={formatar_valor_cupom(conta.taxa_servico)}
        />
        <div className="border-t border-dashed border-input/50 pt-0.5 text-[11px]">
          <ReceiptRow
            left="VALOR A PAGAR R$"
            right={formatar_valor_cupom(conta.total)}
            strong
          />
        </div>
        <div className="pt-0.5">
          <ReceiptRow
            muted
            left={nfce.forma_pagamento ?? 'Cartão de Crédito'}
            right={`R$ ${formatar_valor_cupom(conta.total)}`}
          />
        </div>
      </div>
      <ReceiptDivider />
      <div className="flex flex-col gap-0.5 text-center">
        <p className="text-muted-foreground">
          Consulte pela Chave de Acesso em:
        </p>
        <p className="font-semibold">www.fazenda.rj.gov.br/nfce</p>
        <p className="pt-0.5 tracking-tight">{chave_linhas[0]}</p>
        <p className="tracking-tight">{chave_linhas[1]}</p>
      </div>
      <ReceiptDivider />
      <div className="flex flex-col items-center gap-1 text-center">
        <p>
          CONSUMIDOR:{' '}
          {hospede ? hospede.nome.toUpperCase() : 'NÃO IDENTIFICADO'}
          {hospede ? ` · CPF ${hospede.cpf_mascarado}` : ''}
        </p>
        <p className="text-muted-foreground">
          NFC-e nº {nfce.numero} · Série {nfce.serie}
          {nfce.emitida_em
            ? ` · ${formatar_data_hora_simples(nfce.emitida_em)}`
            : ''}
        </p>
        <p className="text-muted-foreground">Protocolo: {nfce.protocolo}</p>
        <ReceiptQrCode
          value={nfce.chave_acesso ?? comanda.numero}
          aria-label="QR Code NFC-e"
        />
        {nfce.tributos_totais !== null && (
          <p className="text-muted-foreground">
            Tributos Totais (Lei 12.741/12): R${' '}
            {formatar_valor_cupom(nfce.tributos_totais)}
          </p>
        )}
      </div>
    </ReceiptPaper>
  )
}
