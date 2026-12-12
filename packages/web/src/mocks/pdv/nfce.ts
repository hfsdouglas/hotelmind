import type { PdvComanda, PdvNfceEvento } from '@/types/pdv'
import { arredondar } from '@/util/pdv_conta'
import {
  comandas_com_historico,
  comandas_com_rejeicao,
  proximo_numero_nfce,
} from './data'

let sequencia_evento = 1

function evento(
  tipo: PdvNfceEvento['tipo'],
  titulo: string,
  descricao: string,
  segundos_atras: number
): PdvNfceEvento {
  return {
    id: `ev-${sequencia_evento++}`,
    tipo,
    titulo,
    descricao,
    ocorrido_em: new Date(Date.now() - segundos_atras * 1000).toISOString(),
  }
}

function chave_ficticia(numero: string): string {
  return `3326121234567800019065001${numero}1049281732`
}

/** Simulates the SEFAZ answer for a NFC-e emission attempt. */
export function emitir_nfce(comanda: PdvComanda): void {
  if (comandas_com_rejeicao.has(comanda.id)) {
    comandas_com_rejeicao.delete(comanda.id)
    comanda.nfce = {
      ...comanda.nfce,
      status: 'rejeitada',
      eventos: [
        evento(
          'rejeicao',
          'Rejeição 539 · Duplicidade de NFC-e',
          'Falha de comunicação com a SEFAZ. O número da nota já foi utilizado na Série 001.',
          0
        ),
        ...comanda.nfce.eventos,
      ],
    }
    return
  }
  const anteriores = comandas_com_historico.has(comanda.id)
    ? [
        evento(
          'rejeicao',
          'Rejeição 539 · Duplicidade de NFC-e',
          'Diferença na chave de acesso: número 000004820 já utilizado na Série 001.',
          32
        ),
        evento(
          'erro',
          'Erro 215 · Falha no schema XML',
          'CPF do destinatário inválido na tentativa #1. Corrigido antes do reenvio.',
          116
        ),
      ]
    : []
  comandas_com_historico.delete(comanda.id)
  const numero = comanda.nfce.numero ?? proximo_numero_nfce()
  comanda.nfce = {
    status: 'autorizada',
    numero,
    serie: '001',
    chave_acesso: chave_ficticia(numero),
    protocolo: '333260019482715',
    emitida_em: new Date().toISOString(),
    forma_pagamento: 'Cartão de Crédito',
    tributos_totais: arredondar(comanda.conta.subtotal * 0.17),
    eventos: [
      evento(
        'autorizada',
        '100 · Autorizado o uso da NFC-e',
        `SEFAZ-RJ · Protocolo 333260019482715 · ${comanda.operador.nome}`,
        0
      ),
      ...comanda.nfce.eventos,
      ...anteriores,
    ],
  }
}

export function registrar_cancelamento_nfce(comanda: PdvComanda): void {
  comanda.nfce = {
    ...comanda.nfce,
    status: 'cancelada',
    eventos: [
      evento(
        'cancelamento',
        '135 · Cancelamento de NFC-e homologado',
        `SEFAZ-RJ · Cancelada por ${comanda.operador.nome}`,
        0
      ),
      ...comanda.nfce.eventos,
    ],
  }
}
