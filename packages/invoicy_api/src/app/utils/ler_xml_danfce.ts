import { XMLParser } from 'fast-xml-parser'

/** Nó do XML: tags viram propriedades e os atributos levam o prefixo `@_`. */
type No = { [campo: string]: string | No | No[] | undefined }

export interface DanfceItem {
  codigo: string
  descricao: string
  quantidade: number
  unidade: string
  valor_unitario: number
  valor_total: number
}

export interface DanfcePagamento {
  forma: string
  valor: number
}

export interface DanfceConsumidor {
  nome?: string
  documento?: { tipo: 'CPF' | 'CNPJ' | 'Id. Estrangeiro'; valor: string }
  endereco?: string
}

/** Dados do DANFE NFC-e, lidos do XML da nota. Valores em reais. */
export interface DanfceDados {
  ambiente: number
  chave: string
  url_qrcode: string
  url_consulta: string
  emitente: {
    razao_social: string
    cnpj: string
    endereco: string
    estado: string
  }
  serie: string
  numero: string
  /** `dhEmi` como está no XML, com o fuso do emitente. */
  data_emissao: string
  itens: DanfceItem[]
  totais: {
    produtos: number
    descontos: number
    outras_despesas: number
    total: number
    tributos: number
  }
  pagamentos: DanfcePagamento[]
  troco: number
  consumidor: DanfceConsumidor
}

// Tags que repetem. Com um só elemento o parser devolveria um objeto.
const TAGS_LISTA = ['det', 'detPag']

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  // Mantém tudo como texto, para não perder zeros à esquerda (CNPJ, códigos).
  parseTagValue: false,
  parseAttributeValue: false,
  isArray: nome => TAGS_LISTA.includes(nome),
})

function no(valor: string | No | No[] | undefined): No {
  if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
    return valor
  }

  return {}
}

function texto(valor: string | No | No[] | undefined): string {
  if (typeof valor === 'string') {
    return valor
  }

  return ''
}

function numero(valor: string | No | No[] | undefined): number {
  return Number(texto(valor) || 0)
}

function lista(valor: string | No | No[] | undefined): No[] {
  if (Array.isArray(valor)) {
    return valor
  }

  return []
}

function montar_endereco(endereco: No, com_cep = false): string {
  const partes = [
    texto(endereco.xLgr),
    texto(endereco.nro),
    texto(endereco.xCpl),
    texto(endereco.xBairro),
    `${texto(endereco.xMun)} - ${texto(endereco.UF)}`,
  ]

  if (com_cep && endereco.CEP) {
    partes.push(`CEP ${texto(endereco.CEP)}`)
  }

  return partes.filter(Boolean).join(', ')
}

/**
 * Lê o XML da NFC-e (`<NFe>` assinada, com ou sem o `nfeProc`) e devolve os
 * dados do DANFE, sem recalcular nada.
 *
 * @throws Error se o XML não tiver o grupo `infNFe`.
 */
export function ler_xml_danfce(xml: string): DanfceDados {
  const documento = no(parser.parse(xml) as No)
  const nfe = no(no(documento.nfeProc).NFe ?? documento.NFe)
  const inf_nfe = no(nfe.infNFe)

  if (!inf_nfe['@_Id']) {
    throw new Error('XML da NFC-e sem o grupo infNFe.')
  }

  const ide = no(inf_nfe.ide)
  const emit = no(inf_nfe.emit)
  const dest = no(inf_nfe.dest)
  const icms_tot = no(no(inf_nfe.total).ICMSTot)
  const ibscbs_tot = no(no(inf_nfe.total).IBSCBSTot)
  const supl = no(nfe.infNFeSupl)

  const itens = lista(inf_nfe.det).map(det => {
    const prod = no(det.prod)

    return {
      codigo: texto(prod.cProd),
      descricao: texto(prod.xProd),
      quantidade: numero(prod.qCom),
      unidade: texto(prod.uCom),
      valor_unitario: numero(prod.vUnCom),
      valor_total: numero(prod.vProd),
    }
  })

  const pag = no(inf_nfe.pag)

  const pagamentos = lista(pag.detPag).map(det_pag => ({
    forma: texto(det_pag.tPag),
    valor: numero(det_pag.vPag),
  }))

  // Sem vTotTrib, soma os tributos destacados no total da nota.
  let tributos = numero(icms_tot.vTotTrib)

  if (!icms_tot.vTotTrib) {
    tributos =
      numero(icms_tot.vICMS) +
      numero(icms_tot.vPIS) +
      numero(icms_tot.vCOFINS) +
      numero(no(ibscbs_tot.gIBS).vIBS) +
      numero(no(ibscbs_tot.gCBS).vCBS)
  }

  const consumidor: DanfceConsumidor = {}

  if (dest.xNome) {
    consumidor.nome = texto(dest.xNome)
  }
  if (dest.CPF) {
    consumidor.documento = { tipo: 'CPF', valor: texto(dest.CPF) }
  } else if (dest.CNPJ) {
    consumidor.documento = { tipo: 'CNPJ', valor: texto(dest.CNPJ) }
  } else if (dest.idEstrangeiro) {
    consumidor.documento = {
      tipo: 'Id. Estrangeiro',
      valor: texto(dest.idEstrangeiro),
    }
  }
  if (dest.enderDest) {
    consumidor.endereco = montar_endereco(no(dest.enderDest))
  }

  const ender_emit = no(emit.enderEmit)

  return {
    ambiente: numero(ide.tpAmb),
    chave: texto(inf_nfe['@_Id']).replace(/^NFe/, ''),
    url_qrcode: texto(supl.qrCode),
    url_consulta: texto(supl.urlChave),
    emitente: {
      razao_social: texto(emit.xNome),
      cnpj: texto(emit.CNPJ),
      endereco: montar_endereco(ender_emit),
      estado: texto(ender_emit.UF),
    },
    serie: texto(ide.serie),
    numero: texto(ide.nNF),
    data_emissao: texto(ide.dhEmi),
    itens,
    totais: {
      produtos: numero(icms_tot.vProd),
      descontos: numero(icms_tot.vDesc),
      outras_despesas:
        numero(icms_tot.vFrete) +
        numero(icms_tot.vSeg) +
        numero(icms_tot.vOutro),
      total: numero(icms_tot.vNF),
      tributos,
    },
    pagamentos,
    troco: numero(pag.vTroco),
    consumidor,
  }
}
