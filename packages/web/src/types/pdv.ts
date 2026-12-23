import type { DiningTable } from '@hotelmind/contracts'

// TODO(contracts): these PDV types are web-local view models while the PDV API
// does not exist. Move them to packages/.contracts (types only) with the API.

export type PdvMesaStatus = 'livre' | 'ocupada'

/** Dados da comanda aberta, exibidos no card da mesa ocupada. */
export interface PdvMesaAtendimento {
  hospede_nome: string | null
  quarto: string | null
  aberta_em: string
  usuario_nome: string
}

export interface PdvMesa extends DiningTable {
  status: PdvMesaStatus
  comanda_id: string | null
  atendimento: PdvMesaAtendimento | null
}

export interface PdvEstacaoResumo {
  id: string
  descricao: string
  total_mesas: number
}

export interface PdvEstacao extends PdvEstacaoResumo {
  /** Name of the room the map represents (e.g. `Salão Interno`). */
  mapa_descricao: string
  mapa_colunas: number
  mapa_linhas: number
  mesas: PdvMesa[]
}

export type PdvHospedeSituacao = 'hospedado' | 'checkout_previsto_hoje'

export interface PdvHospede {
  id: string
  nome: string
  reserva_numero: string
  quarto: string
  categoria_quarto: string
  situacao: PdvHospedeSituacao
  cpf_mascarado: string
}

export interface PdvHospedeQuarto {
  id: string
  nome: string
  titular: boolean
  menor: boolean
  restricoes: string[]
}

export interface PdvOperador {
  id: string
  nome: string
}

export interface PdvAdicional {
  id: string
  nome: string
  preco: number
}

export interface PdvItemCardapio {
  id: string
  codigo: string
  nome: string
  /** Short name printed on receipts. */
  nome_curto: string
  imagem_url: string | null
  categoria: string
  preco: number
  adicionais: PdvAdicional[]
}

export interface PdvComandaItem {
  id: string
  item_id: string
  codigo: string
  nome: string
  nome_curto: string
  imagem_url: string | null
  categoria: string
  quantidade: number
  preco_base: number
  adicionais: PdvAdicional[]
  /** Add-ons the menu item offers (selected ones are in `adicionais`). */
  adicionais_disponiveis: PdvAdicional[]
  observacao: string
  /** Base price plus add-ons, per unit. */
  preco_unitario: number
  subtotal: number
}

export type PdvComandaStatus = 'aberta' | 'finalizada' | 'cancelada'

export type PdvNfceStatus =
  | 'indisponivel'
  | 'pendente'
  | 'autorizada'
  | 'rejeitada'
  | 'cancelada'

export type PdvNfceEventoTipo =
  | 'autorizada'
  | 'rejeicao'
  | 'erro'
  | 'cancelamento'

export interface PdvNfceEvento {
  id: string
  tipo: PdvNfceEventoTipo
  titulo: string
  descricao: string
  ocorrido_em: string
}

export interface PdvNfce {
  status: PdvNfceStatus
  numero: string | null
  serie: string | null
  chave_acesso: string | null
  protocolo: string | null
  emitida_em: string | null
  forma_pagamento: string | null
  tributos_totais: number | null
  eventos: PdvNfceEvento[]
}

export interface PdvConta {
  subtotal: number
  taxa_servico_percentual: number
  taxa_servico: number
  desconto: number
  total: number
}

export interface PdvEmitente {
  nome_fantasia: string
  razao_social: string
  cnpj: string
  inscricao_estadual: string
  endereco: string
}

export interface PdvComanda {
  id: string
  numero: string
  estacao_id: string
  estacao_descricao: string
  mesa_identificacao: string | null
  hospede: PdvHospede | null
  emitente: PdvEmitente
  /** Point-of-sale terminal number printed on receipts. */
  pdv: string
  operador: PdvOperador
  aberta_em: string
  status: PdvComandaStatus
  observacoes: string
  itens: PdvComandaItem[]
  conta: PdvConta
  nfce: PdvNfce
}

export type PdvTipoImpressao = 'extrato' | 'cozinha' | 'nfce'

/** Arquivo PDF pronto para exibir e imprimir. */
export interface PdvImpressao {
  arquivo_base64: string
}
