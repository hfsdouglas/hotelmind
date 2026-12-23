import type { DiningTable, DiningTableShape } from '@hotelmind/contracts'
import type {
  PdvAdicional,
  PdvComanda,
  PdvComandaItem,
  PdvEmitente,
  PdvEstacao,
  PdvHospede,
  PdvHospedeQuarto,
  PdvItemCardapio,
  PdvMesa,
  PdvNfce,
  PdvOperador,
} from '@/types/pdv'
import {
  calcular_conta,
  preco_unitario,
  TAXA_SERVICO_PERCENTUAL,
} from '@/util/pdv_conta'

// MOCK data of a single hotel. Mutated in memory by the mock requests.

export const EMITENTE: PdvEmitente = {
  nome_fantasia: 'HotelMind Hospitality',
  razao_social: 'HotelMind Hospitality Ltda',
  cnpj: '12.345.678/0001-90',
  inscricao_estadual: '110.042.490',
  endereco: 'Av. Atlântica, 1500 · Rio de Janeiro/RJ',
}

export const operadores: PdvOperador[] = [
  { id: 'op-lucas', nome: 'Lucas Ferreira' },
  { id: 'op-ana', nome: 'Ana Paula Costa' },
  { id: 'op-rafael', nome: 'Rafael Mendes' },
  { id: 'op-camila', nome: 'Camila Rocha' },
]

export const hospedes: PdvHospede[] = [
  {
    id: 'hos-maria',
    nome: 'Maria Souza',
    reserva_numero: '#RES-2026-4189',
    quarto: '204',
    categoria_quarto: 'Suíte Luxo Vista Mar',
    situacao: 'hospedado',
    cpf_mascarado: '***.456.789-**',
  },
  {
    id: 'hos-carlos',
    nome: 'Carlos Eduardo Mendes',
    reserva_numero: '#RES-2026-4120',
    quarto: '201',
    categoria_quarto: 'Apartamento Standard',
    situacao: 'checkout_previsto_hoje',
    cpf_mascarado: '***.123.456-**',
  },
  {
    id: 'hos-ana',
    nome: 'Ana Beatriz Costa',
    reserva_numero: '#RES-2026-4205',
    quarto: '208',
    categoria_quarto: 'Suíte Executiva',
    situacao: 'hospedado',
    cpf_mascarado: '***.987.654-**',
  },
  {
    id: 'hos-rafael',
    nome: 'Rafael Costa',
    reserva_numero: '#RES-2026-4205',
    quarto: '208',
    categoria_quarto: 'Suíte Executiva',
    situacao: 'hospedado',
    cpf_mascarado: '***.321.654-**',
  },
  {
    id: 'hos-fernanda',
    nome: 'Fernanda Oliveira Lima',
    reserva_numero: '#RES-2026-4211',
    quarto: '212',
    categoria_quarto: 'Apartamento Superior',
    situacao: 'hospedado',
    cpf_mascarado: '***.741.852-**',
  },
]

export const hospedes_por_quarto: Record<string, PdvHospedeQuarto[]> = {
  '204': [
    {
      id: 'hq-maria',
      nome: 'Maria Souza',
      titular: true,
      menor: false,
      restricoes: ['Alergia a frutos do mar', 'Intolerância à lactose'],
    },
    {
      id: 'hq-carlos',
      nome: 'Carlos Souza',
      titular: false,
      menor: false,
      restricoes: [],
    },
    {
      id: 'hq-sofia',
      nome: 'Sofia Souza',
      titular: false,
      menor: true,
      restricoes: ['Alergia a amendoim'],
    },
  ],
}

/** Own placeholder illustration (gradient plate) used as the item photo. */
const ADICIONAIS_PRATO: PdvAdicional[] = [
  { id: 'ad-molho', nome: 'Molho madeira extra', preco: 12 },
  { id: 'ad-batata', nome: 'Batata rústica com alecrim', preco: 18 },
  { id: 'ad-ovo', nome: 'Ovo pochê', preco: 9 },
  { id: 'ad-parmesao', nome: 'Queijo parmesão gratinado', preco: 14 },
]

const ADICIONAIS_BEBIDA: PdvAdicional[] = [
  { id: 'ad-gelo', nome: 'Gelo e limão', preco: 0 },
  { id: 'ad-dose', nome: 'Dose extra', preco: 15 },
]

export const cardapio: PdvItemCardapio[] = [
  {
    id: 'it-file',
    nome_curto: 'Filé Mignon Madeira',
    imagem_url: null,
    codigo: '104',
    nome: 'Filé Mignon ao Molho Madeira',
    categoria: 'Pratos',
    preco: 94,
    adicionais: ADICIONAIS_PRATO,
  },
  {
    id: 'it-salmao',
    nome_curto: 'Salmão Grelhado',
    imagem_url: null,
    codigo: '108',
    nome: 'Salmão Grelhado c/ Legumes',
    categoria: 'Pratos',
    preco: 86,
    adicionais: ADICIONAIS_PRATO,
  },
  {
    id: 'it-risoto',
    nome_curto: 'Risoto Funghi',
    imagem_url: null,
    codigo: '112',
    nome: 'Risoto de Funghi Porcini',
    categoria: 'Pratos',
    preco: 72,
    adicionais: ADICIONAIS_PRATO,
  },
  {
    id: 'it-vinho',
    nome_curto: 'Vinho Malbec',
    imagem_url: null,
    codigo: '205',
    nome: 'Vinho Tinto Malbec (Taça)',
    categoria: 'Bebidas',
    preco: 42,
    adicionais: ADICIONAIS_BEBIDA,
  },
  {
    id: 'it-agua',
    nome_curto: 'Água c/ Gás',
    imagem_url: null,
    codigo: '201',
    nome: 'Água Mineral c/ Gás 500ml',
    categoria: 'Bebidas',
    preco: 9.5,
    adicionais: ADICIONAIS_BEBIDA,
  },
  {
    id: 'it-suco',
    nome_curto: 'Suco de Laranja',
    imagem_url: null,
    codigo: '210',
    nome: 'Suco Natural de Laranja',
    categoria: 'Bebidas',
    preco: 16,
    adicionais: [],
  },
  {
    id: 'it-pudim',
    nome_curto: 'Pudim de Leite',
    imagem_url: null,
    codigo: '302',
    nome: 'Pudim de Leite Condensado',
    categoria: 'Sobremesas',
    preco: 24,
    adicionais: [],
  },
  {
    id: 'it-brownie',
    nome_curto: 'Brownie c/ Sorvete',
    imagem_url: null,
    codigo: '305',
    nome: 'Brownie com Sorvete',
    categoria: 'Sobremesas',
    preco: 32,
    adicionais: [],
  },
]

export const categorias_cardapio = ['Pratos', 'Bebidas', 'Sobremesas']

const FORMATOS: DiningTableShape[] = ['QUADRADA', 'REDONDA']

function gerar_mesas(
  prefixo: string,
  quantidade: number,
  colunas: number,
  ocupadas: Record<string, string>
): PdvMesa[] {
  const por_linha = Math.floor((colunas - 1) / 4)
  return Array.from({ length: quantidade }, (_, i) => {
    const identificacao = `M${String(i + 1).padStart(2, '0')}`
    const mesa: DiningTable = {
      id: `${prefixo}-${identificacao.toLowerCase()}`,
      identificacao,
      lugares: i % 3 === 0 ? 6 : 4,
      formato: FORMATOS[i % 2],
      posicao_x: 1 + (i % por_linha) * 4,
      posicao_y: 1 + Math.floor(i / por_linha) * 3,
      rotacao: 0,
    }
    const comanda_id = ocupadas[identificacao] ?? null
    return {
      ...mesa,
      status: comanda_id ? 'ocupada' : 'livre',
      comanda_id,
      atendimento: null,
    }
  })
}

export const estacoes: PdvEstacao[] = [
  {
    id: 'est-restaurante',
    mapa_descricao: 'Salão Interno',
    descricao: 'Restaurante Principal',
    mapa_colunas: 16,
    mapa_linhas: 10,
    total_mesas: 12,
    mesas: gerar_mesas('rest', 12, 16, {
      M01: 'cmd-0412',
      M04: 'cmd-0413',
      M05: 'cmd-0414',
      M08: 'cmd-0415',
      M10: 'cmd-0416',
    }),
  },
  {
    id: 'est-bar',
    mapa_descricao: 'Deck da Piscina',
    descricao: 'Bar da Piscina',
    mapa_colunas: 12,
    mapa_linhas: 8,
    total_mesas: 6,
    mesas: gerar_mesas('bar', 6, 12, {}),
  },
  {
    id: 'est-lobby',
    mapa_descricao: 'Salão do Lobby',
    descricao: 'Lobby Lounge & Café',
    mapa_colunas: 12,
    mapa_linhas: 8,
    total_mesas: 4,
    mesas: gerar_mesas('lobby', 4, 12, {}),
  },
  {
    id: 'est-rooftop',
    mapa_descricao: 'Terraço',
    descricao: 'Rooftop Terraço',
    mapa_colunas: 12,
    mapa_linhas: 8,
    total_mesas: 6,
    mesas: gerar_mesas('roof', 6, 12, {}),
  },
  {
    id: 'est-room-service',
    mapa_descricao: 'Atendimento aos Quartos',
    descricao: 'Room Service 24h',
    mapa_colunas: 12,
    mapa_linhas: 8,
    total_mesas: 0,
    mesas: [],
  },
]

export function find_item_cardapio(id: string): PdvItemCardapio | undefined {
  return cardapio.find(item => item.id === id)
}

export function montar_item(
  id: string,
  item: PdvItemCardapio,
  quantidade: number,
  adicionais: PdvAdicional[],
  observacao: string
): PdvComandaItem {
  const unitario = preco_unitario(item.preco, adicionais)
  return {
    id,
    item_id: item.id,
    codigo: item.codigo,
    nome: item.nome,
    nome_curto: item.nome_curto,
    imagem_url: item.imagem_url,
    categoria: item.categoria,
    quantidade,
    preco_base: item.preco,
    adicionais,
    adicionais_disponiveis: item.adicionais,
    observacao,
    preco_unitario: unitario,
    subtotal: Math.round(unitario * quantidade * 100) / 100,
  }
}

export function recalcular_conta(comanda: PdvComanda): void {
  comanda.conta = calcular_conta(
    comanda.itens.map(item => item.subtotal),
    comanda.conta.taxa_servico_percentual,
    comanda.conta.desconto
  )
}

export const NFCE_INDISPONIVEL: PdvNfce = {
  status: 'indisponivel',
  numero: null,
  serie: null,
  chave_acesso: null,
  protocolo: null,
  emitida_em: null,
  forma_pagamento: null,
  tributos_totais: null,
  eventos: [],
}

function hoje_as(hora: number, minuto: number): string {
  const data = new Date()
  data.setHours(hora, minuto, 0, 0)
  return data.toISOString()
}

function minutos_atras(minutos: number): string {
  return new Date(Date.now() - minutos * 60_000).toISOString()
}

function criar_seed(
  numero: number,
  estacao: PdvEstacao,
  mesa: string,
  hospede: PdvHospede,
  operador: PdvOperador,
  itens: Array<[string, number, string[], string]>
): PdvComanda {
  const comanda: PdvComanda = {
    id: `cmd-${String(numero).padStart(4, '0')}`,
    numero: `#CMD-2026-${String(numero).padStart(4, '0')}`,
    estacao_id: estacao.id,
    estacao_descricao: estacao.descricao,
    mesa_identificacao: mesa,
    hospede,
    emitente: EMITENTE,
    pdv: '01',
    operador,
    aberta_em:
      numero === 412 ? hoje_as(18, 20) : minutos_atras(40 + (numero % 7) * 11),
    status: 'aberta',
    observacoes: '',
    itens: itens.map(([item_id, quantidade, adicionais, observacao], i) => {
      const item = cardapio.find(c => c.id === item_id) as PdvItemCardapio
      return montar_item(
        `ci-${numero}-${i + 1}`,
        item,
        quantidade,
        item.adicionais.filter(a => adicionais.includes(a.id)),
        observacao
      )
    }),
    conta: calcular_conta([], TAXA_SERVICO_PERCENTUAL),
    nfce: { ...NFCE_INDISPONIVEL, eventos: [] },
  }
  recalcular_conta(comanda)
  if (numero === 412)
    comanda.observacoes = 'Servir bebidas antes dos pratos principais.'
  return comanda
}

const restaurante = estacoes[0]

export const comandas: Map<string, PdvComanda> = new Map(
  [
    criar_seed(412, restaurante, 'M01', hospedes[0], operadores[0], [
      ['it-file', 1, [], 'Ponto da carne: ao ponto'],
      ['it-salmao', 1, [], ''],
      ['it-vinho', 2, [], ''],
      ['it-agua', 2, [], 'Com gelo e limão'],
    ]),
    criar_seed(413, restaurante, 'M04', hospedes[1], operadores[1], [
      ['it-risoto', 1, [], ''],
      ['it-suco', 1, [], ''],
    ]),
    criar_seed(414, restaurante, 'M05', hospedes[2], operadores[0], [
      ['it-salmao', 2, ['ad-ovo'], ''],
      ['it-pudim', 2, [], ''],
    ]),
    criar_seed(415, restaurante, 'M08', hospedes[4], operadores[2], [
      ['it-vinho', 1, [], ''],
    ]),
    criar_seed(416, restaurante, 'M10', hospedes[3], operadores[3], [
      ['it-brownie', 1, [], 'Sem calda'],
      ['it-agua', 1, [], ''],
    ]),
  ].map(comanda => [comanda.id, comanda])
)

/** Comandas whose first NFC-e emission is rejected (to exercise the error UI). */
export const comandas_com_historico = new Set<string>(['cmd-0412'])

export const comandas_com_rejeicao = new Set<string>(['cmd-0413'])

let contador_comanda = 417
let contador_item = 1000
let contador_nfce = 4821

export function proximo_numero_comanda(): { id: string; numero: string } {
  const n = contador_comanda++
  return {
    id: `cmd-${String(n).padStart(4, '0')}`,
    numero: `#CMD-2026-${String(n).padStart(4, '0')}`,
  }
}

export function proximo_id_item(): string {
  return `ci-${contador_item++}`
}

export function proximo_numero_nfce(): string {
  return String(contador_nfce++).padStart(9, '0')
}

export function sincronizar_mesas(): void {
  for (const estacao of estacoes) {
    for (const mesa of estacao.mesas) {
      const comanda = [...comandas.values()].find(
        c =>
          c.status === 'aberta' &&
          c.estacao_id === estacao.id &&
          c.mesa_identificacao === mesa.identificacao
      )
      mesa.status = comanda ? 'ocupada' : 'livre'
      mesa.comanda_id = comanda?.id ?? null
      mesa.atendimento = comanda
        ? {
            hospede_nome: comanda.hospede?.nome ?? null,
            quarto: comanda.hospede?.quarto ?? null,
            aberta_em: comanda.aberta_em,
            usuario_nome: comanda.operador.nome,
          }
        : null
    }
  }
}
