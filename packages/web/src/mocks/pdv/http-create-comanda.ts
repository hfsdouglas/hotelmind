// MOCK: replace by POST /pdv/comandas

import type { PdvComanda } from '@/types/pdv'
import { calcular_conta, TAXA_SERVICO_PERCENTUAL } from '@/util/pdv_conta'
import { delay } from '../delay'
import {
  comandas,
  EMITENTE,
  estacoes,
  hospedes,
  NFCE_INDISPONIVEL,
  operadores,
  proximo_numero_comanda,
  sincronizar_mesas,
} from './data'

export interface CreateComandaInput {
  estacao_id: string
  /** Table identification (`M03`); null for direct consumption. */
  mesa_identificacao: string | null
  hospede_id: string | null
}

export async function createComanda(
  input: CreateComandaInput
): Promise<PdvComanda> {
  await delay()
  const estacao = estacoes.find(e => e.id === input.estacao_id)
  if (!estacao) throw new Error('Estação não encontrada.')
  if (input.mesa_identificacao) {
    const mesa = estacao.mesas.find(
      m => m.identificacao === input.mesa_identificacao
    )
    if (!mesa) throw new Error('Mesa não encontrada.')
    if (mesa.status === 'ocupada') throw new Error('A mesa já está ocupada.')
  }
  const hospede = input.hospede_id
    ? (hospedes.find(h => h.id === input.hospede_id) ?? null)
    : null
  const { id, numero } = proximo_numero_comanda()
  const comanda: PdvComanda = {
    id,
    numero,
    estacao_id: estacao.id,
    estacao_descricao: estacao.descricao,
    mesa_identificacao: input.mesa_identificacao,
    hospede,
    emitente: EMITENTE,
    pdv: '01',
    operador: operadores[0],
    aberta_em: new Date().toISOString(),
    status: 'aberta',
    observacoes: '',
    itens: [],
    conta: calcular_conta([], TAXA_SERVICO_PERCENTUAL),
    nfce: { ...NFCE_INDISPONIVEL, eventos: [] },
  }
  comandas.set(id, comanda)
  sincronizar_mesas()
  return structuredClone(comanda)
}
