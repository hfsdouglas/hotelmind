import type { NFCeData, NFCeItem } from '@/app/types/nfce'
import type { EmitenteResponse } from '@/core/repositories/emitente/emitente.repository'
import type { NfceResponse } from '@/core/repositories/nfce/nfce.repository'

/** Monta os dados da NFC-e para o `DocNFe` a partir da nota salva e do emitente. */
export function montar_nfce_data(
  nfce: NfceResponse,
  emitente: EmitenteResponse
): NFCeData {
  return {
    indicador_presenca: nfce.indicador_presenca,
    destinatario: nfce.destinatario,
    transporte: nfce.transporte,
    intermediacao: nfce.intermediacao,
    emitente,
    serie: nfce.serie,
    numero: nfce.numero,
    codigo_numerico: nfce.codigo_numerico,
    data_emissao: nfce.data_emissao,
    itens: nfce.itens.map(item => ({
      codigo: item.codigo,
      gtin: item.gtin,
      descricao: item.descricao,
      ncm: item.ncm,
      cest: item.cest ?? undefined,
      codigo_beneficio: item.codigo_beneficio ?? undefined,
      cfop: item.cfop,
      unidade: item.unidade,
      quantidade: item.quantidade,
      valor_unitario: item.valor_unitario,
      // O item é tributado na mesma unidade e valor da venda.
      gtin_tributavel: item.gtin,
      unidade_tributavel: item.unidade,
      quantidade_tributavel: item.quantidade,
      valor_unitario_tributavel: item.valor_unitario,
      compoe_total: 1,
      frete: item.frete ?? undefined,
      desconto: item.desconto ?? undefined,
      outras_despesas: item.outras_despesas ?? undefined,
      icms: item.icms as NFCeItem['icms'],
      pis: (item.pis ?? undefined) as NFCeItem['pis'],
      cofins: (item.cofins ?? undefined) as NFCeItem['cofins'],
      ibscbs: (item.ibscbs ?? undefined) as NFCeItem['ibscbs'],
    })),
    pagamentos: nfce.pagamentos,
    informacoes_complementares: nfce.informacoes_complementares ?? undefined,
  }
}
