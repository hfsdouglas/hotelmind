// MOCK: layout dos cupons, que a API do PDV vai gerar em PDF.
import { formatar_brl } from '@/lib/reserva_format'
import type { PdvComanda } from '@/types/pdv'
import {
  formatar_chave_acesso,
  formatar_data_hora,
  formatar_data_hora_simples,
  formatar_valor_cupom,
  operador_curto,
} from '@/util/pdv_conta'
import type { BlocoCupom, EstiloTexto } from './pdf-cupom'

const DIVISOR: BlocoCupom = { tipo: 'divisor' }
const ESPACO: BlocoCupom = { tipo: 'espaco' }

function centro(texto: string, estilo: EstiloTexto = {}): BlocoCupom {
  return { tipo: 'texto', texto, centro: true, ...estilo }
}

function texto(conteudo: string, estilo: EstiloTexto = {}): BlocoCupom {
  return { tipo: 'texto', texto: conteudo, ...estilo }
}

function sublinha(conteudo: string, estilo: EstiloTexto = {}): BlocoCupom {
  return {
    tipo: 'texto',
    texto: conteudo,
    recuo: true,
    seta: true,
    ...estilo,
  }
}

function linha(
  esquerda: string,
  direita?: string,
  estilo: EstiloTexto = {}
): BlocoCupom {
  return { tipo: 'linha', esquerda, direita, ...estilo }
}

function mesa_de(comanda: PdvComanda): string | undefined {
  if (!comanda.mesa_identificacao) return undefined
  return `MESA ${comanda.mesa_identificacao}`
}

function abertura_de(comanda: PdvComanda): BlocoCupom {
  const data = formatar_data_hora(comanda.aberta_em)
  const operador = operador_curto(comanda.operador.nome)
  return texto(`${data} · ${operador}`, { cinza: true })
}

/** Via da cozinha: só itens e observações, nunca valores. */
export function cupom_cozinha(comanda: PdvComanda): BlocoCupom[] {
  const { hospede } = comanda
  const blocos: BlocoCupom[] = [
    centro('VIA COZINHA · PRODUÇÃO', { negrito: true, destaque: true }),
    centro(`${comanda.estacao_descricao.toUpperCase()} · PDV ${comanda.pdv}`, {
      cinza: true,
    }),
    DIVISOR,
    linha(`COMANDA ${comanda.numero}`, mesa_de(comanda), { negrito: true }),
    abertura_de(comanda),
  ]
  if (hospede) {
    const nome = hospede.nome.toUpperCase()
    blocos.push(texto(`HÓSPEDE: ${nome} (QTO ${hospede.quarto})`))
  }
  blocos.push(
    DIVISOR,
    texto('QTD · ITEM PARA PREPARO', { negrito: true, cinza: true })
  )

  for (const item of comanda.itens) {
    blocos.push(
      ESPACO,
      texto(`${item.quantidade}x ${item.nome_curto}`, { negrito: true })
    )
    for (const adicional of item.adicionais) {
      blocos.push(sublinha(`+ ${adicional.nome}`))
    }
    if (item.observacao) blocos.push(sublinha(`OBS: ${item.observacao}`))
  }

  if (comanda.observacoes) {
    blocos.push(
      DIVISOR,
      texto('OBSERVAÇÕES GERAIS:', { negrito: true, cinza: true }),
      texto(comanda.observacoes)
    )
  }
  blocos.push(
    DIVISOR,
    centro('ORDEM DE PREPARO', { negrito: true }),
    centro('DOCUMENTO SEM VALORES', { cinza: true })
  )
  return blocos
}

/** Conferência de conta, com valores e sem valor fiscal. */
export function cupom_extrato(comanda: PdvComanda): BlocoCupom[] {
  const { hospede, conta, emitente } = comanda
  const blocos: BlocoCupom[] = [
    centro(emitente.nome_fantasia.toUpperCase(), { negrito: true }),
    centro(`${comanda.estacao_descricao.toUpperCase()} · PDV ${comanda.pdv}`, {
      cinza: true,
    }),
    centro(`CNPJ ${emitente.cnpj}`, { cinza: true }),
    DIVISOR,
    linha(`COMANDA ${comanda.numero}`, mesa_de(comanda)),
    abertura_de(comanda),
  ]
  if (hospede) {
    const nome = hospede.nome.toUpperCase()
    blocos.push(
      texto(`HÓSPEDE: ${nome} (QTO ${hospede.quarto})`),
      texto(`RESERVA: ${hospede.reserva_numero}`, { cinza: true })
    )
  }
  blocos.push(
    DIVISOR,
    linha('QTD ITEM', 'VALOR', { negrito: true, cinza: true })
  )

  for (const item of comanda.itens) {
    blocos.push(
      ESPACO,
      linha(
        `${item.quantidade}x ${item.nome_curto}`,
        formatar_valor_cupom(item.subtotal)
      )
    )
    for (const adicional of item.adicionais) {
      blocos.push(sublinha(`+ ${adicional.nome}`, { cinza: true }))
    }
    if (item.observacao) {
      blocos.push(sublinha(`Obs: ${item.observacao}`, { cinza: true }))
    }
  }

  blocos.push(
    DIVISOR,
    linha('SUBTOTAL', formatar_brl(conta.subtotal)),
    linha(
      `TAXA SERVIÇO (${conta.taxa_servico_percentual}%)`,
      formatar_brl(conta.taxa_servico)
    ),
    DIVISOR,
    linha('TOTAL', formatar_brl(conta.total), {
      negrito: true,
      destaque: true,
    }),
    DIVISOR
  )
  if (hospede) {
    blocos.push(
      {
        tipo: 'assinatura',
        rotulo: 'ASSINATURA DO HÓSPEDE',
        legenda: `${hospede.nome.toUpperCase()} · QTO ${hospede.quarto}`,
      },
      DIVISOR
    )
  }
  blocos.push(centro('CONFERÊNCIA DE CONTA', { negrito: true }))
  if (hospede) blocos.push(centro('ACERTO NO CHECK-OUT', { cinza: true }))
  blocos.push(centro('DOCUMENTO SEM VALOR FISCAL', { cinza: true }))
  return blocos
}

/** DANFE NFC-e (documento auxiliar da nota ao consumidor). */
export function cupom_nfce(comanda: PdvComanda): BlocoCupom[] {
  const { nfce, conta, emitente, hospede } = comanda
  const quantidade_total = comanda.itens.reduce(
    (soma, item) => soma + item.quantidade,
    0
  )
  const chave = nfce.chave_acesso
    ? formatar_chave_acesso(nfce.chave_acesso)
    : ''
  const blocos: BlocoCupom[] = [
    centro(emitente.razao_social.toUpperCase(), {
      negrito: true,
      destaque: true,
    }),
    centro(`CNPJ ${emitente.cnpj} · IE ${emitente.inscricao_estadual}`, {
      cinza: true,
    }),
    centro(emitente.endereco.toUpperCase(), { cinza: true }),
    centro('DANFE NFC-e · Documento Auxiliar', { negrito: true }),
    DIVISOR,
    linha('CÓD DESCRIÇÃO', 'TOTAL', { negrito: true, cinza: true }),
  ]

  for (const item of comanda.itens) {
    const unitario = formatar_valor_cupom(item.preco_unitario)
    blocos.push(
      ESPACO,
      linha(
        `${item.codigo} ${item.nome_curto}`,
        formatar_valor_cupom(item.subtotal)
      ),
      {
        tipo: 'texto',
        texto: `${item.quantidade} UN x ${unitario}`,
        recuo: true,
        cinza: true,
      }
    )
  }

  blocos.push(
    DIVISOR,
    linha('QTD. TOTAL DE ITENS', String(quantidade_total)),
    linha('VALOR TOTAL R$', formatar_valor_cupom(conta.subtotal)),
    linha(
      `TAXA SERVIÇO (${conta.taxa_servico_percentual}%)`,
      formatar_valor_cupom(conta.taxa_servico)
    ),
    DIVISOR,
    linha('VALOR A PAGAR R$', formatar_valor_cupom(conta.total), {
      negrito: true,
      destaque: true,
    }),
    linha(
      nfce.forma_pagamento ?? 'Cartão de Crédito',
      `R$ ${formatar_valor_cupom(conta.total)}`,
      { cinza: true }
    ),
    DIVISOR,
    centro('Consulte pela Chave de Acesso em:', { cinza: true }),
    centro('www.fazenda.rj.gov.br/nfce', { negrito: true }),
    centro(chave.slice(0, 24)),
    centro(chave.slice(25)),
    DIVISOR
  )

  const consumidor = hospede
    ? `${hospede.nome.toUpperCase()} · CPF ${hospede.cpf_mascarado}`
    : 'NÃO IDENTIFICADO'
  const emissao = nfce.emitida_em
    ? ` · ${formatar_data_hora_simples(nfce.emitida_em)}`
    : ''
  blocos.push(
    centro(`CONSUMIDOR: ${consumidor}`),
    centro(`NFC-e nº ${nfce.numero} · Série ${nfce.serie}${emissao}`, {
      cinza: true,
    }),
    centro(`Protocolo: ${nfce.protocolo}`, { cinza: true }),
    { tipo: 'qr', valor: nfce.chave_acesso ?? comanda.numero }
  )
  if (nfce.tributos_totais !== null) {
    const tributos = formatar_valor_cupom(nfce.tributos_totais)
    blocos.push(
      centro(`Tributos Totais (Lei 12.741/12): R$ ${tributos}`, {
        cinza: true,
      })
    )
  }
  return blocos
}
