import type { DanfceDados } from '@/app/utils/ler_xml_danfce'
import { escape_xml } from '@/app/utils/xml'

// Códigos da tag tPag (Anexo I, campo YA02).
const NOMES_DAS_FORMAS: Record<string, string> = {
  '01': 'Dinheiro',
  '02': 'Cheque',
  '03': 'Cartão de Crédito',
  '04': 'Cartão de Débito',
  '05': 'Crédito Loja',
  '10': 'Vale Alimentação',
  '11': 'Vale Refeição',
  '12': 'Vale Presente',
  '13': 'Vale Combustível',
  '15': 'Boleto Bancário',
  '16': 'Depósito Bancário',
  '17': 'PIX',
  '18': 'Transferência bancária, Carteira Digital',
  '19': 'Programa de fidelidade, Cashback, Crédito Virtual',
  '90': 'Sem pagamento',
  '91': 'Pagamento posterior',
  '99': 'Outros',
}

const FORMATO_VALOR = { minimumFractionDigits: 2, maximumFractionDigits: 2 }

function moeda(valor: number): string {
  return valor.toLocaleString('pt-BR', FORMATO_VALOR)
}

/** `AAAA-MM-DDThh:mm:ss-03:00` vira `DD/MM/AAAA hh:mm:ss`. */
function formatar_data_hora(data_hora: string): string {
  return data_hora
    .slice(0, 19)
    .replace(/^(\d{4})-(\d{2})-(\d{2})T/, '$3/$2/$1 ')
}

/**
 * Monta o HTML do DANFE NFC-e para bobina, nas divisões do Manual de Padrões.
 *
 * @param dados - Dados lidos do XML da nota.
 * @param protocolo - Número do protocolo e data de autorização, já formatada.
 *   Nulo no preview, que sai marcado como sem valor fiscal.
 * @param qrcode_imagem - Imagem do QR Code, como data URL.
 */
export function montar_html_danfce(
  dados: DanfceDados,
  protocolo: { numero: string; data_autorizacao: string } | null,
  qrcode_imagem: string
): string {
  const { emitente, totais, consumidor } = dados

  const cnpj = emitente.cnpj.replace(
    /^(.{2})(.{3})(.{3})(.{4})(.{2})$/,
    '$1.$2.$3/$4-$5'
  )

  const linhas = dados.itens.map(item => {
    const colunas = [
      escape_xml(item.codigo),
      escape_xml(item.descricao),
      item.quantidade.toLocaleString('pt-BR'),
      escape_xml(item.unidade),
      moeda(item.valor_unitario),
      moeda(item.valor_total),
    ]

    return `<tr><td>${colunas.join('</td><td>')}</td></tr>`
  })

  const lista_totais = [
    `<p>Qtde. total de itens: ${dados.itens.length}</p>`,
    `<p>Valor dos produtos R$: ${moeda(totais.produtos)}</p>`,
    `<p>Desconto R$: ${moeda(totais.descontos)}</p>`,
    `<p>Outras despesas R$: ${moeda(totais.outras_despesas)}</p>`,
    `<p><strong>Valor total R$: ${moeda(totais.total)}</strong></p>`,
  ]

  const pagamentos = ['<p class="titulo">Formas de pagamento</p>']

  for (const pagamento of dados.pagamentos) {
    const nome = NOMES_DAS_FORMAS[pagamento.forma] ?? 'Outros'

    pagamentos.push(`<p>${nome}: R$ ${moeda(pagamento.valor)}</p>`)
  }

  if (dados.troco > 0) {
    pagamentos.push(`<p>Troco R$: ${moeda(dados.troco)}</p>`)
  }

  const lista_consumidor = ['<p class="titulo">Consumidor</p>']
  const { documento } = consumidor

  if (!consumidor.nome && !documento) {
    lista_consumidor.push('<p>CONSUMIDOR NÃO IDENTIFICADO</p>')
  }

  if (consumidor.nome) {
    lista_consumidor.push(`<p>Nome: ${escape_xml(consumidor.nome)}</p>`)
  }

  if (documento) {
    let valor_documento = documento.valor

    if (documento.tipo === 'CPF') {
      valor_documento = valor_documento.replace(
        /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
        '$1.$2.$3-$4'
      )
    }
    if (documento.tipo === 'CNPJ') {
      valor_documento = valor_documento.replace(
        /^(.{2})(.{3})(.{3})(.{4})(.{2})$/,
        '$1.$2.$3/$4-$5'
      )
    }

    lista_consumidor.push(
      `<p>${documento.tipo}: ${escape_xml(valor_documento)}</p>`
    )
  }

  if (consumidor.endereco) {
    lista_consumidor.push(`<p>Endereço: ${escape_xml(consumidor.endereco)}</p>`)
  }

  let aviso_homologacao = ''
  let aviso_preview = ''

  if (!protocolo) {
    aviso_preview =
      '<p class="centro titulo" style="color:#f00">PRÉ-VISUALIZAÇÃO – SEM VALOR FISCAL</p>'
  }

  if (dados.ambiente === 2) {
    aviso_homologacao =
      '<p style="margin-top:10px">EMITIDA EM AMBIENTE DE HOMOLOGAÇÃO – SEM VALOR FISCAL</p>'
  }

  // A chave é impressa em 11 blocos de 4 caracteres.
  const chave_em_blocos = dados.chave.replace(/(.{4})(?=.)/g, '$1 ')
  const emissao = formatar_data_hora(dados.data_emissao)

  const separador = '<div class="sep"></div>'

  const html = [
    '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">',
    // Ajusta o texto e a tabela de itens à largura da bobina.
    '<style>body{margin:0;font:10px sans-serif;text-align:left}p{margin:2px 0}table{width:100%;border-collapse:collapse}th,td{padding:1px 2px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{white-space:nowrap}td:nth-child(n+3){white-space:nowrap;overflow-wrap:normal}.sep{margin:10px 0;border-top:1px dashed #000}.centro{text-align:center}.titulo{font-size:13px;font-weight:bold;margin:2px 0 4px}</style>',
    '</head><body>',
    aviso_preview,
    // Cabeçalho: razão social, CNPJ e endereço
    `<header><p><strong>${escape_xml(emitente.razao_social)}</strong></p><p>CNPJ: ${cnpj}</p><p>${escape_xml(emitente.endereco)}</p></header>`,
    separador,
    '<p class="centro"><strong>Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica</strong></p>',
    separador,
    // Itens
    '<table><tr><th>Código</th><th>Descrição</th><th>Qtde</th><th>Un</th><th>Valor unit.</th><th>Valor total</th></tr>',
    linhas.join(''),
    '</table>',
    separador,
    // Totais
    lista_totais.join(''),
    separador,
    // Formas de pagamento
    pagamentos.join(''),
    separador,
    // Chave de acesso
    `<p class="titulo">Chave de acesso</p><p><strong>${chave_em_blocos}</strong></p><p style="margin-top:8px">Consulte pela Chave de Acesso em ${escape_xml(dados.url_consulta)}</p>`,
    // QR Code, com no mínimo 25 mm
    `<div style="margin:20px 0"><img src="${qrcode_imagem}" alt="QR Code" style="display:block;margin:0 auto;width:25mm;height:25mm"></div>`,
    separador,
    // Consumidor
    lista_consumidor.join(''),
    separador,
    // Identificação da nota e protocolo
    `<p>Nº: ${escape_xml(dados.numero)}</p><p>Série: ${escape_xml(dados.serie)}</p><p>Emissão: ${emissao}</p><p>Via consumidor</p>`,
    protocolo
      ? `<p>Protocolo de autorização: ${escape_xml(protocolo.numero)}</p><p>Data de autorização: ${protocolo.data_autorizacao}</p>`
      : '',
    separador,
    // Tributos totais incidentes
    `<p>Tributos totais incidentes (Lei Federal 12.741/2012): R$ ${moeda(totais.tributos)}</p>`,
    aviso_homologacao,
    '</body></html>',
  ].join('')

  return html
}
