import { createHash, createSign, X509Certificate } from 'node:crypto'

// Configurações
import { VERSAO_APLICATIVO } from '@/app/config/aplicativo'
import { CONSULTA } from '@/app/config/consulta'
import { NAMESPACE_NFE } from '@/app/config/namespaces'

// Erros
import {
  NFCeCFOPError,
  NFCeError,
  NFCeICMSRegimeError,
  NFCeMEIError,
} from '@/app/errors/NFCeError'

// Tipos
import type { Ambiente } from '@/app/types/ambiente'
import type { ChaveAcessoData } from '@/app/types/chave_acesso'
import type { NFCeEndereco } from '@/app/types/destinatario'
import type { NFCeIBSCBS } from '@/app/types/ibscbs'
import type { NFCeICMS } from '@/app/types/icms'
import type {
  NFCeData,
  NFCeItem,
  NFCeProtocolo,
  NFCeXML,
} from '@/app/types/nfce'
import type { NFCeAtendimento } from '@/app/types/outros'
import type { NFCePISCOFINS } from '@/app/types/piscofins'

// Utils
import { gerar_chave_acesso } from '@/app/utils/chave_acesso'
import { gerar_pdf_base64 } from '@/app/utils/pdf'
import { format_data_hora, UFS } from '@/app/utils/uf'
import { escape_xml } from '@/app/utils/xml'

const NAMESPACE_ASSINATURA = 'http://www.w3.org/2000/09/xmldsig#'
const C14N = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315'

const MODELO = '65'
const TIPO_EMISSAO = '1'
const NATUREZA_OPERACAO = 'VENDA AO CONSUMIDOR'
// 4 = DANFE NFC-e impresso.
const FORMATO_DANFE = 4

interface DocNFCeProps {
  nfce: NFCeData
  ambiente: Ambiente
  chave_privada: string
  certificado: string
}

export class DocNFe {
  constructor(private readonly props: DocNFCeProps) {}

  /** Chave de acesso da NFC-e, com o modelo e o tipo de emissão fixos. */
  static getChaveAcesso(
    data: Omit<ChaveAcessoData, 'modelo' | 'tipo_emissao'>
  ): string {
    return gerar_chave_acesso({
      ...data,
      modelo: MODELO,
      tipo_emissao: TIPO_EMISSAO,
    })
  }

  // Indicador de presença 4 é para entrega, que exige destinatário, endereço, transporte e intermediação.
  getAtendimento(nfce: NFCeData): NFCeAtendimento {
    if (nfce.indicador_presenca !== 4) {
      return {
        indicador_presenca: 1,
        destinatario: nfce.destinatario ?? undefined,
      }
    }

    const { destinatario, transporte, intermediacao } = nfce
    const endereco = destinatario?.endereco

    if (!destinatario || !endereco || !transporte || !intermediacao) {
      throw new NFCeError(`Nota ${nfce.numero} sem os dados da entrega.`)
    }

    return {
      indicador_presenca: 4,
      destinatario: { ...destinatario, endereco },
      transporte,
      intermediacao,
    }
  }

  /** Monta a NFC-e assinada, com a chave de acesso e o QR Code (versão 3). */
  makeXML(): NFCeXML {
    const { nfce, ambiente } = this.props
    const { emitente } = nfce

    this.validarRegime()

    const atendimento = this.getAtendimento(nfce)
    const data_hora = format_data_hora(nfce.data_emissao, emitente.estado)
    const codigo_uf = UFS[emitente.estado].codigo
    const { codigo_numerico } = nfce

    const chave = DocNFe.getChaveAcesso({
      uf: emitente.estado,
      data_emissao: nfce.data_emissao,
      cnpj: emitente.cnpj,
      serie: nfce.serie,
      numero: nfce.numero,
      codigo_numerico,
    })
    const digito = chave.slice(-1)

    let indicador_intermediador = ''

    if (atendimento.indicador_presenca === 4) {
      indicador_intermediador = `<indIntermed>${atendimento.intermediacao.indicador}</indIntermed>`
    }

    // Valores fixos: a NFC-e só admite saída (B11-10), operação interna
    // (B11a-10), finalidade normal (B25-20) e consumidor final (B25a-10).
    // `procEmi` 0 é a emissão por aplicativo do próprio contribuinte.
    const ide = [
      '<ide>',
      `<cUF>${codigo_uf}</cUF>`,
      `<cNF>${codigo_numerico}</cNF>`,
      `<natOp>${NATUREZA_OPERACAO}</natOp>`,
      `<mod>${MODELO}</mod>`,
      `<serie>${nfce.serie}</serie>`,
      `<nNF>${nfce.numero}</nNF>`,
      `<dhEmi>${data_hora}</dhEmi>`,
      '<tpNF>1</tpNF>',
      '<idDest>1</idDest>',
      `<cMunFG>${emitente.cmun}</cMunFG>`,
      `<tpImp>${FORMATO_DANFE}</tpImp>`,
      `<tpEmis>${TIPO_EMISSAO}</tpEmis>`,
      `<cDV>${digito}</cDV>`,
      `<tpAmb>${ambiente}</tpAmb>`,
      '<finNFe>1</finNFe>',
      '<indFinal>1</indFinal>',
      `<indPres>${nfce.indicador_presenca}</indPres>`,
      indicador_intermediador,
      '<procEmi>0</procEmi>',
      `<verProc>${VERSAO_APLICATIVO}</verProc>`,
      '</ide>',
    ].join('')

    const detalhes = nfce.itens
      .map((item, indice) => this.getDet(item, indice + 1))
      .join('')

    // Sem entrega a domicílio, a NFC-e não tem frete (regra X02-10).
    let transp = '<transp><modFrete>9</modFrete></transp>'
    let intermediador = ''

    if (atendimento.indicador_presenca === 4) {
      const { modalidade, transportador } = atendimento.transporte
      const campos: string[] = []

      if ('cnpj' in transportador) {
        campos.push(`<CNPJ>${transportador.cnpj}</CNPJ>`)
      } else {
        campos.push(`<CPF>${transportador.cpf}</CPF>`)
      }
      if (transportador.nome) {
        campos.push(`<xNome>${escape_xml(transportador.nome)}</xNome>`)
      }
      if (transportador.inscricao_estadual) {
        campos.push(`<IE>${transportador.inscricao_estadual}</IE>`)
      }
      if (transportador.endereco) {
        campos.push(`<xEnder>${escape_xml(transportador.endereco)}</xEnder>`)
      }
      if (transportador.cidade) {
        campos.push(`<xMun>${escape_xml(transportador.cidade)}</xMun>`)
      }
      if (transportador.estado) {
        campos.push(`<UF>${transportador.estado}</UF>`)
      }

      transp = `<transp><modFrete>${modalidade}</modFrete><transporta>${campos.join('')}</transporta></transp>`

      if (atendimento.intermediacao.indicador === 1) {
        const { cnpj, identificador } = atendimento.intermediacao
        intermediador = `<infIntermed><CNPJ>${cnpj}</CNPJ><idCadIntTran>${escape_xml(identificador)}</idCadIntTran></infIntermed>`
      }
    }

    const formas_de_pagamento: string[] = []
    let total_pago = 0

    for (const pagamento of nfce.pagamentos) {
      let cartao = ''

      if (pagamento.cartao) {
        const campos = [
          `<tpIntegra>${pagamento.cartao.tipo_integracao}</tpIntegra>`,
        ]

        if (pagamento.cartao.cnpj) {
          campos.push(`<CNPJ>${pagamento.cartao.cnpj}</CNPJ>`)
        }
        if (pagamento.cartao.bandeira) {
          campos.push(`<tBand>${pagamento.cartao.bandeira}</tBand>`)
        }
        if (pagamento.cartao.autorizacao) {
          campos.push(
            `<cAut>${escape_xml(pagamento.cartao.autorizacao)}</cAut>`
          )
        }

        cartao = `<card>${campos.join('')}</card>`
      }

      let indicador = ''

      if (pagamento.indicador !== undefined) {
        indicador = `<indPag>${pagamento.indicador}</indPag>`
      }

      formas_de_pagamento.push(
        `<detPag>${indicador}<tPag>${pagamento.forma}</tPag><vPag>${pagamento.valor.toFixed(2)}</vPag>${cartao}</detPag>`
      )
      total_pago += Math.round(pagamento.valor * 100)
    }

    let total_nota = 0

    for (const item of nfce.itens) {
      if (item.compoe_total === 1) {
        total_nota += Math.round(item.quantidade * item.valor_unitario * 100)
      }

      total_nota += Math.round((item.frete ?? 0) * 100)
      total_nota += Math.round((item.seguro ?? 0) * 100)
      total_nota -= Math.round((item.desconto ?? 0) * 100)
      total_nota += Math.round((item.outras_despesas ?? 0) * 100)
    }

    const troco = total_pago - total_nota

    if (troco > 0) {
      formas_de_pagamento.push(`<vTroco>${(troco / 100).toFixed(2)}</vTroco>`)
    }

    const pag = `<pag>${formas_de_pagamento.join('')}</pag>`

    let informacoes_adicionais = ''

    if (nfce.informacoes_complementares) {
      const texto = escape_xml(nfce.informacoes_complementares)
      informacoes_adicionais = `<infAdic><infCpl>${texto}</infCpl></infAdic>`
    }

    // A ordem dos grupos segue o leiaute do Anexo I.
    const inf_nfe = [
      `<infNFe Id="NFe${chave}" versao="4.00">`,
      ide,
      this.getEmitente(),
      this.getDestinatario(),
      detalhes,
      this.getTotal(),
      transp,
      pag,
      intermediador,
      informacoes_adicionais,
      '</infNFe>',
    ].join('')

    // QR Code versão 3 on-line: NT 2025.001, item 04. Não usa CSC.
    const consulta = CONSULTA.nfce[emitente.estado][ambiente]
    const url_qrcode = `${consulta.url_qrcode}?p=${chave}|3|${ambiente}`

    const informacoes_suplementares = [
      '<infNFeSupl>',
      `<qrCode>${url_qrcode}</qrCode>`,
      `<urlChave>${consulta.url_chave}</urlChave>`,
      '</infNFeSupl>',
    ].join('')

    const xml = [
      `<NFe xmlns="${NAMESPACE_NFE}">`,
      inf_nfe,
      informacoes_suplementares,
      this.assinar(inf_nfe, chave),
      '</NFe>',
    ].join('')

    return { chave, xml, url_qrcode, url_consulta: consulta.url_chave }
  }

  /**
   * Monta o DANFE NFC-e em PDF, nas divisões do Manual de Padrões.
   * `qrcode_imagem` é a imagem do `url_qrcode`, como data URL.
   * Devolve o PDF codificado em base64.
   */
  async makeDANFCE(
    nota: NFCeXML,
    protocolo: NFCeProtocolo,
    qrcode_imagem: string
  ): Promise<string> {
    const { nfce, ambiente } = this.props
    const { emitente } = nfce
    const formato_valor = { minimumFractionDigits: 2, maximumFractionDigits: 2 }

    const cnpj = emitente.cnpj.replace(
      /^(.{2})(.{3})(.{3})(.{4})(.{2})$/,
      '$1.$2.$3/$4-$5'
    )

    const endereco = [
      emitente.logradouro,
      emitente.numero,
      emitente.complemento,
      emitente.bairro,
      `${emitente.cidade} - ${emitente.estado}`,
    ]
      .filter(Boolean)
      .join(', ')

    const linhas: string[] = []
    let total_produtos = 0
    let total_acrescimos = 0
    let total_descontos = 0
    let total_ibs = 0
    let total_cbs = 0

    for (const item of nfce.itens) {
      const valor_item = Math.round(item.quantidade * item.valor_unitario * 100)

      if (item.compoe_total === 1) {
        total_produtos += valor_item
      }

      total_acrescimos += Math.round((item.frete ?? 0) * 100)
      total_acrescimos += Math.round((item.seguro ?? 0) * 100)
      total_acrescimos += Math.round((item.outras_despesas ?? 0) * 100)
      total_descontos += Math.round((item.desconto ?? 0) * 100)

      if (item.ibscbs) {
        total_ibs += Math.round(item.ibscbs.valor_ibs_uf * 100)
        total_ibs += Math.round(item.ibscbs.valor_ibs_mun * 100)
        total_cbs += Math.round(item.ibscbs.valor_cbs * 100)
      }

      const colunas = [
        escape_xml(item.codigo),
        escape_xml(item.descricao),
        item.quantidade.toLocaleString('pt-BR'),
        escape_xml(item.unidade),
        item.valor_unitario.toLocaleString('pt-BR', formato_valor),
        (valor_item / 100).toLocaleString('pt-BR', formato_valor),
      ]

      linhas.push(`<tr><td>${colunas.join('</td><td>')}</td></tr>`)
    }

    const total_a_pagar = total_produtos + total_acrescimos - total_descontos

    const totais = [
      `<p>Qtde. total de itens: ${nfce.itens.length}</p>`,
      `<p>Valor total R$: ${(total_produtos / 100).toLocaleString('pt-BR', formato_valor)}</p>`,
    ]

    if (total_acrescimos > 0) {
      totais.push(
        `<p>Acréscimos R$: ${(total_acrescimos / 100).toLocaleString('pt-BR', formato_valor)}</p>`
      )
    }
    if (total_descontos > 0) {
      totais.push(
        `<p>Desconto R$: ${(total_descontos / 100).toLocaleString('pt-BR', formato_valor)}</p>`
      )
    }

    totais.push(
      `<p>Valor a pagar R$: ${(total_a_pagar / 100).toLocaleString('pt-BR', formato_valor)}</p>`
    )

    // Códigos da tag tPag (Anexo I, campo YA02).
    const nomes_das_formas: Record<string, string> = {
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

    let total_pago = 0

    for (const pagamento of nfce.pagamentos) {
      const nome = nomes_das_formas[pagamento.forma] ?? 'Outros'
      const valor = pagamento.valor.toLocaleString('pt-BR', formato_valor)

      total_pago += Math.round(pagamento.valor * 100)
      totais.push(`<p>${nome}: ${valor}</p>`)
    }

    const troco = total_pago - total_a_pagar

    if (troco > 0) {
      totais.push(
        `<p>Troco R$: ${(troco / 100).toLocaleString('pt-BR', formato_valor)}</p>`
      )
    }

    if (total_ibs > 0 || total_cbs > 0) {
      totais.push('<p>TRIBUTOS MERAMENTE INFORMATIVOS</p>')
      totais.push(
        `<p>IBS R$: ${(total_ibs / 100).toLocaleString('pt-BR', formato_valor)}</p>`
      )
      totais.push(
        `<p>CBS R$: ${(total_cbs / 100).toLocaleString('pt-BR', formato_valor)}</p>`
      )
    }

    let consumidor = 'CONSUMIDOR NÃO IDENTIFICADO'

    if (nfce.destinatario) {
      if ('cpf' in nfce.destinatario) {
        consumidor = `CONSUMIDOR CPF: ${nfce.destinatario.cpf}`
      } else if ('cnpj' in nfce.destinatario) {
        consumidor = `CONSUMIDOR CNPJ: ${nfce.destinatario.cnpj}`
      } else {
        consumidor = `CONSUMIDOR Id. Estrangeiro: ${escape_xml(nfce.destinatario.id_estrangeiro)}`
      }
    }

    let aviso_homologacao = ''

    if (ambiente === 2) {
      aviso_homologacao =
        '<p>EMITIDA EM AMBIENTE DE HOMOLOGAÇÃO – SEM VALOR FISCAL</p>'
    }

    // As datas são impressas no horário local do emitente.
    const emissao = format_data_hora(nfce.data_emissao, emitente.estado)
      .slice(0, 19)
      .replace(/^(\d{4})-(\d{2})-(\d{2})T/, '$3/$2/$1 ')
    const autorizacao = format_data_hora(
      protocolo.data_autorizacao,
      emitente.estado
    )
      .slice(0, 19)
      .replace(/^(\d{4})-(\d{2})-(\d{2})T/, '$3/$2/$1 ')

    // A chave é impressa em 11 blocos de 4 caracteres.
    const chave_em_blocos = nota.chave.replace(/(.{4})(?=.)/g, '$1 ')

    const html = [
      '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">',
      // Ajusta o texto e a tabela de itens à largura da bobina.
      '<style>body{margin:0;font:10px sans-serif;text-align:center}table{width:100%;border-collapse:collapse}th,td{padding:1px;overflow-wrap:anywhere}</style>',
      '</head><body>',
      // Divisão I: cabeçalho
      `<header><p>CNPJ: ${cnpj}</p><p>${escape_xml(emitente.razao_social)}</p><p>${escape_xml(endereco)}</p>`,
      '<p>Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica</p></header>',
      // Divisão II: itens
      '<table><tr><th>Código</th><th>Descrição</th><th>Qtde</th><th>Un</th><th>Valor unit.</th><th>Valor total</th></tr>',
      linhas.join(''),
      '</table>',
      // Divisão III: totais
      totais.join(''),
      // Divisão IV: consulta pela chave
      `<p>Consulte pela Chave de Acesso em ${nota.url_consulta}</p><p>${chave_em_blocos}</p>`,
      // Divisão V: QR Code, com no mínimo 25 mm
      `<img src="${qrcode_imagem}" alt="QR Code" style="width:25mm;height:25mm">`,
      // Divisões VI e VII: consumidor, identificação e protocolo
      `<p>${consumidor}</p>`,
      `<p>NFC-e nº ${nfce.numero} Série ${nfce.serie} ${emissao}</p>`,
      `<p>Protocolo de autorização: ${protocolo.numero} ${autorizacao}</p>`,
      // Divisão VIII: mensagem fiscal
      aviso_homologacao,
      '</body></html>',
    ].join('')

    const danfe_base64 = await gerar_pdf_base64(html)

    return danfe_base64
  }

  /** Grupo C: emitente. */
  getEmitente(): string {
    const { emitente } = this.props.nfce

    const endereco = [
      `<xLgr>${escape_xml(emitente.logradouro)}</xLgr>`,
      `<nro>${escape_xml(emitente.numero)}</nro>`,
    ]

    if (emitente.complemento) {
      endereco.push(`<xCpl>${escape_xml(emitente.complemento)}</xCpl>`)
    }

    endereco.push(
      `<xBairro>${escape_xml(emitente.bairro)}</xBairro>`,
      `<cMun>${emitente.cmun}</cMun>`,
      `<xMun>${escape_xml(emitente.cidade)}</xMun>`,
      `<UF>${emitente.estado}</UF>`,
      `<CEP>${emitente.cep}</CEP>`,
      '<cPais>1058</cPais>',
      '<xPais>BRASIL</xPais>'
    )

    if (emitente.telefone) {
      endereco.push(`<fone>${emitente.telefone}</fone>`)
    }

    const campos = [
      `<CNPJ>${emitente.cnpj}</CNPJ>`,
      `<xNome>${escape_xml(emitente.razao_social)}</xNome>`,
    ]

    if (emitente.nome_fantasia) {
      campos.push(`<xFant>${escape_xml(emitente.nome_fantasia)}</xFant>`)
    }

    campos.push(
      `<enderEmit>${endereco.join('')}</enderEmit>`,
      `<IE>${emitente.inscricao_estadual}</IE>`,
      `<CRT>${emitente.crt}</CRT>`
    )

    return `<emit>${campos.join('')}</emit>`
  }

  /** Grupo E: destinatário. Opcional na venda no balcão. */
  getDestinatario(): string {
    const { nfce, ambiente } = this.props
    const atendimento = this.getAtendimento(nfce)
    const { destinatario } = atendimento

    if (!destinatario) {
      return ''
    }

    const campos: string[] = []

    if ('cpf' in destinatario) {
      campos.push(`<CPF>${destinatario.cpf}</CPF>`)
    } else if ('cnpj' in destinatario) {
      campos.push(`<CNPJ>${destinatario.cnpj}</CNPJ>`)
    } else {
      campos.push(
        `<idEstrangeiro>${escape_xml(destinatario.id_estrangeiro)}</idEstrangeiro>`
      )
    }

    let nome = destinatario.nome

    // Texto obrigatório em homologação (regra E04-20).
    if (ambiente === 2) {
      nome = 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL'
    }

    if (nome) {
      campos.push(`<xNome>${escape_xml(nome)}</xNome>`)
    }

    if (atendimento.indicador_presenca === 4) {
      campos.push(
        this.getEnderecoDestinatario(atendimento.destinatario.endereco)
      )
    }

    // NFC-e: sempre não contribuinte e sem IE.
    campos.push('<indIEDest>9</indIEDest>')

    return `<dest>${campos.join('')}</dest>`
  }

  /** Grupo E05: endereço de entrega do destinatário. */
  getEnderecoDestinatario(endereco: NFCeEndereco): string {
    const campos = [
      `<xLgr>${escape_xml(endereco.logradouro)}</xLgr>`,
      `<nro>${escape_xml(endereco.numero)}</nro>`,
    ]

    if (endereco.complemento) {
      campos.push(`<xCpl>${escape_xml(endereco.complemento)}</xCpl>`)
    }

    campos.push(
      `<xBairro>${escape_xml(endereco.bairro)}</xBairro>`,
      `<cMun>${endereco.cmun}</cMun>`,
      `<xMun>${escape_xml(endereco.cidade)}</xMun>`,
      `<UF>${endereco.estado}</UF>`
    )

    if (endereco.cep) {
      campos.push(`<CEP>${endereco.cep}</CEP>`)
    }

    // A NFC-e é sempre uma operação interna.
    campos.push('<cPais>1058</cPais>', '<xPais>BRASIL</xPais>')

    if (endereco.telefone) {
      campos.push(`<fone>${endereco.telefone}</fone>`)
    }

    return `<enderDest>${campos.join('')}</enderDest>`
  }

  /** Grupos H, I e M: um item, com os seus impostos. */
  getDet(item: NFCeItem, numero_item: number): string {
    this.validarICMS(item, numero_item)

    const valor_total = Math.round(item.quantidade * item.valor_unitario * 100)

    let descricao = item.descricao

    // Texto obrigatório no primeiro item em homologação (regra I04-10).
    if (this.props.ambiente === 2 && numero_item === 1) {
      descricao =
        'NOTA FISCAL EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL'
    }

    const produto = [
      `<cProd>${escape_xml(item.codigo)}</cProd>`,
      `<cEAN>${item.gtin}</cEAN>`,
      `<xProd>${escape_xml(descricao)}</xProd>`,
      `<NCM>${item.ncm}</NCM>`,
    ]

    if (item.cest) {
      produto.push(`<CEST>${item.cest}</CEST>`)
    }
    if (item.codigo_beneficio) {
      produto.push(`<cBenef>${item.codigo_beneficio}</cBenef>`)
    }

    produto.push(
      `<CFOP>${item.cfop}</CFOP>`,
      `<uCom>${escape_xml(item.unidade)}</uCom>`,
      `<qCom>${item.quantidade.toFixed(4)}</qCom>`,
      `<vUnCom>${item.valor_unitario.toFixed(10)}</vUnCom>`,
      `<vProd>${(valor_total / 100).toFixed(2)}</vProd>`,
      `<cEANTrib>${item.gtin_tributavel}</cEANTrib>`,
      `<uTrib>${escape_xml(item.unidade_tributavel)}</uTrib>`,
      `<qTrib>${item.quantidade_tributavel.toFixed(4)}</qTrib>`,
      `<vUnTrib>${item.valor_unitario_tributavel.toFixed(10)}</vUnTrib>`
    )

    // Campos com valor zero não são informados (MOC, item 4.2.1.3).
    if (item.frete) {
      produto.push(`<vFrete>${item.frete.toFixed(2)}</vFrete>`)
    }
    if (item.seguro) {
      produto.push(`<vSeg>${item.seguro.toFixed(2)}</vSeg>`)
    }
    if (item.desconto) {
      produto.push(`<vDesc>${item.desconto.toFixed(2)}</vDesc>`)
    }
    if (item.outras_despesas) {
      produto.push(`<vOutro>${item.outras_despesas.toFixed(2)}</vOutro>`)
    }

    produto.push(`<indTot>${item.compoe_total}</indTot>`)

    const impostos = [
      this.getICMSGrupo(item.icms),
      this.getIPIGrupo(),
      this.getPISCOFINSGrupo(item.pis, item.cofins),
      this.getIBSCBSGrupo(item.ibscbs),
    ].join('')

    return `<det nItem="${numero_item}"><prod>${produto.join('')}</prod><imposto>${impostos}</imposto></det>`
  }

  /**
   * Recusa o regime sem grupo de ICMS definido. A NT 2025.002 deixa as
   * orientações dos CRT 1, 2 e 4 para uma NT futura. Os CRT 1 e 2 usam os
   * grupos do Anexo I, mas o CRT 4 fica bloqueado até essa NT.
   */
  validarRegime(): void {
    const { crt } = this.props.nfce.emitente

    if (crt === 4) {
      throw new NFCeMEIError()
    }
  }

  /**
   * ICMS do item conforme o regime: CRT 1 e 2 usam CSOSN e CRT 3 usa CST
   * (regras N12-20 e N12a-10). O CFOP deve ser compatível com o código.
   */
  validarICMS(item: NFCeItem, numero_item: number): void {
    this.validarRegime()

    const { crt } = this.props.nfce.emitente
    const usa_csosn = 'csosn' in item.icms
    // Por ora, o CRT 2 segue o CRT 1. Pendência: a regra N12a-10
    // (facultativa) só prevê CSOSN para o CRT 1.
    const exige_csosn = crt === 1 || crt === 2

    if (usa_csosn !== exige_csosn) {
      throw new NFCeICMSRegimeError(numero_item, crt)
    }

    const codigo = 'csosn' in item.icms ? item.icms.csosn : item.icms.cst

    // Regras N12a-40 (CSOSN) e N12-40 (CST).
    let cfops_permitidos = ['5101', '5102', '5103', '5104', '5115']

    // ICMS cobrado antes por substituição tributária: N12a-44 e N12-44.
    if (codigo === '500' || codigo === '60') {
      cfops_permitidos = ['5405', '5656', '5667']
    }

    if (!cfops_permitidos.includes(item.cfop)) {
      throw new NFCeCFOPError(numero_item, item.cfop, cfops_permitidos)
    }
  }

  /** Grupo N: ICMS. */
  getICMSGrupo(icms: NFCeICMS): string {
    const origem = `<orig>${icms.origem}</orig>`

    if ('csosn' in icms) {
      const csosn = `<CSOSN>${icms.csosn}</CSOSN>`

      if (icms.csosn === '500') {
        const valores: string[] = []

        if (icms.st_retido) {
          valores.push(
            `<vBCSTRet>${icms.st_retido.base_calculo.toFixed(2)}</vBCSTRet>`,
            `<pST>${icms.st_retido.aliquota.toFixed(4)}</pST>`,
            `<vICMSSTRet>${icms.st_retido.valor.toFixed(2)}</vICMSSTRet>`
          )
        }

        if (icms.efetivo) {
          valores.push(
            `<pRedBCEfet>${icms.efetivo.reducao_bc.toFixed(4)}</pRedBCEfet>`,
            `<vBCEfet>${icms.efetivo.base_calculo.toFixed(2)}</vBCEfet>`,
            `<pICMSEfet>${icms.efetivo.aliquota.toFixed(4)}</pICMSEfet>`,
            `<vICMSEfet>${icms.efetivo.valor.toFixed(2)}</vICMSEfet>`
          )
        }

        return `<ICMS><ICMSSN500>${origem}${csosn}${valores.join('')}</ICMSSN500></ICMS>`
      }

      // Só a tributação própria: a NFC-e não aceita ST no 900 (regra N12a-34).
      if (icms.csosn === '900') {
        const valores = [
          `<modBC>${icms.modalidade_bc}</modBC>`,
          `<vBC>${icms.base_calculo.toFixed(2)}</vBC>`,
          `<pICMS>${icms.aliquota.toFixed(4)}</pICMS>`,
          `<vICMS>${icms.valor.toFixed(2)}</vICMS>`,
        ].join('')

        return `<ICMS><ICMSSN900>${origem}${csosn}${valores}</ICMSSN900></ICMS>`
      }

      return `<ICMS><ICMSSN102>${origem}${csosn}</ICMSSN102></ICMS>`
    }

    const cst = `<CST>${icms.cst}</CST>`

    if (icms.cst === '00') {
      const valores = [
        `<modBC>${icms.modalidade_bc}</modBC>`,
        `<vBC>${icms.base_calculo.toFixed(2)}</vBC>`,
        `<pICMS>${icms.aliquota.toFixed(4)}</pICMS>`,
        `<vICMS>${icms.valor.toFixed(2)}</vICMS>`,
      ].join('')

      return `<ICMS><ICMS00>${origem}${cst}${valores}</ICMS00></ICMS>`
    }

    if (icms.cst === '20') {
      const valores = [
        `<modBC>${icms.modalidade_bc}</modBC>`,
        `<pRedBC>${icms.reducao_bc.toFixed(4)}</pRedBC>`,
        `<vBC>${icms.base_calculo.toFixed(2)}</vBC>`,
        `<pICMS>${icms.aliquota.toFixed(4)}</pICMS>`,
        `<vICMS>${icms.valor.toFixed(2)}</vICMS>`,
      ].join('')

      return `<ICMS><ICMS20>${origem}${cst}${valores}</ICMS20></ICMS>`
    }

    if (icms.cst === '60') {
      return `<ICMS><ICMS60>${origem}${cst}</ICMS60></ICMS>`
    }

    return `<ICMS><ICMS40>${origem}${cst}</ICMS40></ICMS>`
  }

  /**
   * Grupo UB: IBS e CBS (NT 2025.002).
   * Pendência: as orientações para os CRT 1, 2 e 4 sairão em NT futura.
   */
  getIBSCBSGrupo(ibscbs?: NFCeIBSCBS): string {
    if (!ibscbs) {
      return ''
    }

    const valor_ibs = ibscbs.valor_ibs_uf + ibscbs.valor_ibs_mun

    return [
      '<IBSCBS>',
      `<CST>${ibscbs.cst}</CST>`,
      `<cClassTrib>${ibscbs.classificacao}</cClassTrib>`,
      '<gIBSCBS>',
      `<vBC>${ibscbs.base_calculo.toFixed(2)}</vBC>`,
      `<gIBSUF><pIBSUF>${ibscbs.aliquota_ibs_uf.toFixed(4)}</pIBSUF><vIBSUF>${ibscbs.valor_ibs_uf.toFixed(2)}</vIBSUF></gIBSUF>`,
      `<gIBSMun><pIBSMun>${ibscbs.aliquota_ibs_mun.toFixed(4)}</pIBSMun><vIBSMun>${ibscbs.valor_ibs_mun.toFixed(2)}</vIBSMun></gIBSMun>`,
      `<vIBS>${valor_ibs.toFixed(2)}</vIBS>`,
      `<gCBS><pCBS>${ibscbs.aliquota_cbs.toFixed(4)}</pCBS><vCBS>${ibscbs.valor_cbs.toFixed(2)}</vCBS></gCBS>`,
      '</gIBSCBS>',
      '</IBSCBS>',
    ].join('')
  }

  /** Grupos Q (PIS) e S (COFINS). Opcionais na NFC-e. */
  getPISCOFINSGrupo(pis?: NFCePISCOFINS, cofins?: NFCePISCOFINS): string {
    const tributos = [
      { nome: 'PIS', dados: pis },
      { nome: 'COFINS', dados: cofins },
    ]
    const grupos: string[] = []

    for (const { nome, dados } of tributos) {
      if (!dados) {
        continue
      }

      const cst = `<CST>${dados.cst}</CST>`

      // CST 04 a 09: não tributado, sem valores.
      if (!('valor' in dados)) {
        grupos.push(`<${nome}><${nome}NT>${cst}</${nome}NT></${nome}>`)
        continue
      }

      // CST 01 e 02: por alíquota. CST 49 a 99: outras operações.
      let grupo = `${nome}Outr`

      if (dados.cst === '01' || dados.cst === '02') {
        grupo = `${nome}Aliq`
      }

      const valores = [
        `<vBC>${dados.base_calculo.toFixed(2)}</vBC>`,
        `<p${nome}>${dados.aliquota.toFixed(4)}</p${nome}>`,
        `<v${nome}>${dados.valor.toFixed(2)}</v${nome}>`,
      ].join('')

      grupos.push(`<${nome}><${grupo}>${cst}${valores}</${grupo}></${nome}>`)
    }

    return grupos.join('')
  }

  /** Grupo O: a NFC-e não pode ter IPI (regra O01-10, rejeição 742). */
  getIPIGrupo(): string {
    return ''
  }

  /** Grupo W: totais da nota, somados em centavos. */
  getTotal(): string {
    let base_icms = 0
    let valor_icms = 0
    let produtos = 0
    let frete = 0
    let seguro = 0
    let descontos = 0
    let outras_despesas = 0
    let pis = 0
    let cofins = 0
    let possui_ibscbs = false
    let base_ibscbs = 0
    let ibs_uf = 0
    let ibs_mun = 0
    let cbs = 0

    for (const item of this.props.nfce.itens) {
      if (item.compoe_total === 1) {
        produtos += Math.round(item.quantidade * item.valor_unitario * 100)
      }

      frete += Math.round((item.frete ?? 0) * 100)
      seguro += Math.round((item.seguro ?? 0) * 100)
      descontos += Math.round((item.desconto ?? 0) * 100)
      outras_despesas += Math.round((item.outras_despesas ?? 0) * 100)
      if (item.pis && 'valor' in item.pis) {
        pis += Math.round(item.pis.valor * 100)
      }
      if (item.cofins && 'valor' in item.cofins) {
        cofins += Math.round(item.cofins.valor * 100)
      }

      // Só os CST 00 e 20 e o CSOSN 900 têm ICMS próprio entre os grupos
      // suportados.
      if ('valor' in item.icms) {
        base_icms += Math.round(item.icms.base_calculo * 100)
        valor_icms += Math.round(item.icms.valor * 100)
      }

      if (item.ibscbs) {
        possui_ibscbs = true
        base_ibscbs += Math.round(item.ibscbs.base_calculo * 100)
        ibs_uf += Math.round(item.ibscbs.valor_ibs_uf * 100)
        ibs_mun += Math.round(item.ibscbs.valor_ibs_mun * 100)
        cbs += Math.round(item.ibscbs.valor_cbs * 100)
      }
    }

    // Composição do vNF: regra W16-10.
    const total_nota = produtos - descontos + frete + seguro + outras_despesas
    const zero = '0.00'

    const icms_total = [
      '<ICMSTot>',
      `<vBC>${(base_icms / 100).toFixed(2)}</vBC>`,
      `<vICMS>${(valor_icms / 100).toFixed(2)}</vICMS>`,
      `<vICMSDeson>${zero}</vICMSDeson>`,
      `<vFCP>${zero}</vFCP>`,
      `<vBCST>${zero}</vBCST>`,
      `<vST>${zero}</vST>`,
      `<vFCPST>${zero}</vFCPST>`,
      `<vFCPSTRet>${zero}</vFCPSTRet>`,
      `<vProd>${(produtos / 100).toFixed(2)}</vProd>`,
      `<vFrete>${(frete / 100).toFixed(2)}</vFrete>`,
      `<vSeg>${(seguro / 100).toFixed(2)}</vSeg>`,
      `<vDesc>${(descontos / 100).toFixed(2)}</vDesc>`,
      `<vII>${zero}</vII>`,
      `<vIPI>${zero}</vIPI>`,
      `<vIPIDevol>${zero}</vIPIDevol>`,
      `<vPIS>${(pis / 100).toFixed(2)}</vPIS>`,
      `<vCOFINS>${(cofins / 100).toFixed(2)}</vCOFINS>`,
      `<vOutro>${(outras_despesas / 100).toFixed(2)}</vOutro>`,
      `<vNF>${(total_nota / 100).toFixed(2)}</vNF>`,
      '</ICMSTot>',
    ].join('')

    let ibscbs_total = ''

    if (possui_ibscbs) {
      ibscbs_total = [
        '<IBSCBSTot>',
        `<vBCIBSCBS>${(base_ibscbs / 100).toFixed(2)}</vBCIBSCBS>`,
        '<gIBS>',
        `<gIBSUF><vDif>${zero}</vDif><vDevTrib>${zero}</vDevTrib><vIBSUF>${(ibs_uf / 100).toFixed(2)}</vIBSUF></gIBSUF>`,
        `<gIBSMun><vDif>${zero}</vDif><vDevTrib>${zero}</vDevTrib><vIBSMun>${(ibs_mun / 100).toFixed(2)}</vIBSMun></gIBSMun>`,
        `<vIBS>${((ibs_uf + ibs_mun) / 100).toFixed(2)}</vIBS>`,
        `<vCredPres>${zero}</vCredPres><vCredPresCondSus>${zero}</vCredPresCondSus>`,
        '</gIBS>',
        `<gCBS><vDif>${zero}</vDif><vDevTrib>${zero}</vDevTrib><vCBS>${(cbs / 100).toFixed(2)}</vCBS>`,
        `<vCredPres>${zero}</vCredPres><vCredPresCondSus>${zero}</vCredPresCondSus></gCBS>`,
        '</IBSCBSTot>',
      ].join('')
    }

    return `<total>${icms_total}${ibscbs_total}</total>`
  }

  /**
   * Assinatura XML da tag `infNFe` (MOC, item 4.2.4): RSA-SHA1, só com o
   * certificado do emitente. Como o XML é gerado sem espaços, a forma canônica
   * é o próprio texto com o namespace declarado na tag assinada.
   */
  assinar(inf_nfe: string, chave: string): string {
    const inf_nfe_canonico = inf_nfe.replace(
      '<infNFe ',
      `<infNFe xmlns="${NAMESPACE_NFE}" `
    )
    const digest = createHash('sha1').update(inf_nfe_canonico).digest('base64')

    const signed_info = [
      '<SignedInfo>',
      `<CanonicalizationMethod Algorithm="${C14N}"></CanonicalizationMethod>`,
      `<SignatureMethod Algorithm="${NAMESPACE_ASSINATURA}rsa-sha1"></SignatureMethod>`,
      `<Reference URI="#NFe${chave}">`,
      '<Transforms>',
      `<Transform Algorithm="${NAMESPACE_ASSINATURA}enveloped-signature"></Transform>`,
      `<Transform Algorithm="${C14N}"></Transform>`,
      '</Transforms>',
      `<DigestMethod Algorithm="${NAMESPACE_ASSINATURA}sha1"></DigestMethod>`,
      `<DigestValue>${digest}</DigestValue>`,
      '</Reference>',
      '</SignedInfo>',
    ].join('')

    const signed_info_canonico = signed_info.replace(
      '<SignedInfo>',
      `<SignedInfo xmlns="${NAMESPACE_ASSINATURA}">`
    )
    const assinatura = createSign('RSA-SHA1')
      .update(signed_info_canonico)
      .sign(this.props.chave_privada, 'base64')

    const certificado = new X509Certificate(
      this.props.certificado
    ).raw.toString('base64')

    return [
      `<Signature xmlns="${NAMESPACE_ASSINATURA}">`,
      signed_info,
      `<SignatureValue>${assinatura}</SignatureValue>`,
      `<KeyInfo><X509Data><X509Certificate>${certificado}</X509Certificate></X509Data></KeyInfo>`,
      '</Signature>',
    ].join('')
  }
}
