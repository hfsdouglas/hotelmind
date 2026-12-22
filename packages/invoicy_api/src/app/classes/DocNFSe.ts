import { createHash, createSign, X509Certificate } from 'node:crypto'

// Configurações
import { VERSAO_APLICATIVO } from '@/app/config/aplicativo'
import { NAMESPACE_NFSE } from '@/app/config/namespaces'

// Erros
import {
  NFSeCampoObrigatorioError,
  NFSeDescontoError,
  NFSeRetencaoError,
  NFSeTotTribError,
} from '@/app/errors/NFSeError'

// Tipos
import type {
  DocNFSeProps,
  NFSeEmitente,
  NFSeEndereco,
  NFSeTomador,
  NFSeTotTrib,
  NFSeXML,
} from '@/app/types/nfse'

// Utils
import { format_data_hora } from '@/app/utils/uf'
import { escape_xml } from '@/app/utils/xml'

const NAMESPACE_ASSINATURA = 'http://www.w3.org/2000/09/xmldsig#'
const C14N = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315'

const VERSAO_LEIAUTE = '1.02'
const EMITENTE_PRESTADOR = 1
const FINALIDADE_REGULAR = 0
const DESTINATARIO_TOMADOR = 0
const INSCRICAO_CNPJ = 2
// Todo XML da NFS-e começa com a declaração de codificação UTF-8.
const DECLARACAO_XML = '<?xml version="1.0" encoding="UTF-8"?>'
// 0 = sem regime especial de tributação, quando o emitente não informa.
const REGIME_ESPECIAL_NENHUM = 0

export class DocNFSe {
  constructor(private readonly props: DocNFSeProps) {}

  /**
   * Identificador da DPS, com 45 posições: "DPS" + município emissor (7) +
   * tipo de inscrição (1) + CNPJ (14) + série (5) + número da DPS (15).
   */
  static getId(
    cmun: string,
    cnpj: string,
    serie: number,
    n_dps: number
  ): string {
    const serie_posicoes = String(serie).padStart(5, '0')
    const n_dps_posicoes = String(n_dps).padStart(15, '0')

    return `DPS${cmun}${INSCRICAO_CNPJ}${cnpj}${serie_posicoes}${n_dps_posicoes}`
  }

  /** Monta a DPS assinada, pronta para o `POST /nfse` da Sefin Nacional. */
  makeXML(): NFSeXML {
    const { nfse, ambiente } = this.props
    const { emitente } = nfse

    this.validar()

    const id = DocNFSe.getId(
      emitente.cmun,
      emitente.cnpj,
      nfse.serie,
      nfse.n_dps
    )
    const data_hora = format_data_hora(nfse.dh_emi, emitente.estado)
    const competencia = nfse.d_compet.toISOString().slice(0, 10)

    // A ordem dos elementos segue o `TCInfDPS` do XSD.
    const campos = [
      `<tpAmb>${ambiente}</tpAmb>`,
      `<dhEmi>${data_hora}</dhEmi>`,
      `<verAplic>${VERSAO_APLICATIVO}</verAplic>`,
      `<serie>${nfse.serie}</serie>`,
      `<nDPS>${nfse.n_dps}</nDPS>`,
      `<dCompet>${competencia}</dCompet>`,
      `<tpEmit>${EMITENTE_PRESTADOR}</tpEmit>`,
      `<finNFSe>${FINALIDADE_REGULAR}</finNFSe>`,
      `<cLocEmi>${emitente.cmun}</cLocEmi>`,
      this.getPrestador(),
      this.getTomador(),
      `<indDest>${DESTINATARIO_TOMADOR}</indDest>`,
      this.getServico(),
      this.getValores(),
    ]

    const inf_dps = `<infDPS Id="${id}">${campos.join('')}</infDPS>`

    const xml = [
      DECLARACAO_XML,
      `<DPS xmlns="${NAMESPACE_NFSE}" versao="${VERSAO_LEIAUTE}">`,
      inf_dps,
      this.assinar(inf_dps, id),
      '</DPS>',
    ].join('')

    return { id, xml }
  }

  /** Dados obrigatórios informados; depois, as regras entre campos. */
  validar(): void {
    const { nfse } = this.props
    const { emitente } = nfse

    this.validarEmitente(emitente)

    this.exigir('serie', nfse.serie)
    this.exigir('n_dps', nfse.n_dps)
    this.exigir('dh_emi', nfse.dh_emi)
    this.exigir('d_compet', nfse.d_compet)
    this.exigir('c_loc_prestacao', nfse.c_loc_prestacao)
    this.exigir('c_trib_nac', nfse.c_trib_nac)
    this.exigir('x_desc_serv', nfse.x_desc_serv)
    this.exigir('v_serv', nfse.v_serv)
    this.exigir('trib_issqn', nfse.trib_issqn)
    this.exigir('tp_ret_issqn', nfse.tp_ret_issqn)
    this.exigir('tot_trib', nfse.tot_trib)

    this.validarTotalTributos()

    if (nfse.trib_issqn !== 1 && nfse.tp_ret_issqn !== 1) {
      throw new NFSeRetencaoError(nfse.n_dps, nfse.trib_issqn)
    }

    const descontos = (nfse.v_desc_incond ?? 0) + (nfse.v_desc_cond ?? 0)

    if (descontos > nfse.v_serv) {
      throw new NFSeDescontoError(nfse.n_dps)
    }
  }

  /**
   * O total aproximado de tributos depende da situação no Simples Nacional:
   * a ME/EPP informa só o percentual do Simples (`pTotTribSN`); o MEI não o
   * informa; o não optante não informa nenhum dos dois.
   */
  private validarTotalTributos(): void {
    const { nfse } = this.props
    const { op_simp_nac } = nfse.emitente
    const percentual_sn = 'p_tot_trib_sn' in nfse.tot_trib

    if (op_simp_nac === 3 && !percentual_sn) {
      throw new NFSeTotTribError(
        nfse.n_dps,
        'ME/EPP não admite indTotTrib: informe o percentual do Simples (pTotTribSN).'
      )
    }

    if (op_simp_nac === 2 && percentual_sn) {
      throw new NFSeTotTribError(nfse.n_dps, 'MEI não admite pTotTribSN.')
    }

    if (op_simp_nac === 1) {
      throw new NFSeTotTribError(
        nfse.n_dps,
        'não optante do Simples não admite indTotTrib nem pTotTribSN: informe os totais de tributos federais, estaduais e municipais.'
      )
    }
  }

  /** Dados obrigatórios do prestador. */
  private validarEmitente(emitente: NFSeEmitente): void {
    this.exigir('emitente', emitente)
    this.exigir('emitente.cnpj', emitente.cnpj)
    this.exigir('emitente.cmun', emitente.cmun)
    this.exigir('emitente.op_simp_nac', emitente.op_simp_nac)
  }

  /** Lança se o dado não foi informado (zero é um valor válido). */
  private exigir(campo: string, valor: unknown): void {
    const vazio =
      valor === undefined ||
      valor === null ||
      (typeof valor === 'string' && !valor.trim())

    if (vazio) {
      throw new NFSeCampoObrigatorioError(campo)
    }
  }

  /**
   * Grupo `prest`: o emitente. Como o prestador emite a própria DPS, o nome e o
   * endereço não são informados: a Sefin os busca no cadastro do CNPJ.
   */
  getPrestador(): string {
    const { emitente } = this.props.nfse

    const campos = [`<CNPJ>${emitente.cnpj}</CNPJ>`]

    if (emitente.inscricao_municipal) {
      campos.push(`<IM>${emitente.inscricao_municipal}</IM>`)
    }
    if (emitente.telefone) {
      campos.push(`<fone>${emitente.telefone}</fone>`)
    }
    if (emitente.email) {
      campos.push(`<email>${escape_xml(emitente.email)}</email>`)
    }

    const regime = [`<opSimpNac>${emitente.op_simp_nac}</opSimpNac>`]

    // O regime de apuração só vale para a ME/EPP optante (opSimpNac 3).
    if (emitente.op_simp_nac === 3 && emitente.reg_ap_trib_sn) {
      regime.push(`<regApTribSN>${emitente.reg_ap_trib_sn}</regApTribSN>`)
    }

    regime.push(
      `<regEspTrib>${emitente.reg_esp_trib ?? REGIME_ESPECIAL_NENHUM}</regEspTrib>`
    )
    campos.push(`<regTrib>${regime.join('')}</regTrib>`)

    return `<prest>${campos.join('')}</prest>`
  }

  /** Grupo `toma`. Opcional. */
  getTomador(): string {
    const { toma } = this.props.nfse

    if (!toma) {
      return ''
    }

    const campos = [this.getDocumentoTomador(toma)]

    if (toma.nome) {
      campos.push(`<xNome>${escape_xml(toma.nome)}</xNome>`)
    }
    if (toma.endereco) {
      campos.push(this.getEndereco(toma.endereco))
    }
    if (toma.telefone) {
      campos.push(`<fone>${toma.telefone}</fone>`)
    }
    if (toma.email) {
      campos.push(`<email>${escape_xml(toma.email)}</email>`)
    }

    return `<toma>${campos.join('')}</toma>`
  }

  getDocumentoTomador(toma: NFSeTomador): string {
    if ('cnpj' in toma) {
      return `<CNPJ>${toma.cnpj}</CNPJ>`
    }

    return `<CPF>${toma.cpf}</CPF>`
  }

  /** Grupo `end` nacional. */
  getEndereco(endereco: NFSeEndereco): string {
    const campos = [
      `<endNac><cMun>${endereco.cmun}</cMun><CEP>${endereco.cep}</CEP></endNac>`,
      `<xLgr>${escape_xml(endereco.logradouro)}</xLgr>`,
      `<nro>${escape_xml(endereco.numero)}</nro>`,
    ]

    if (endereco.complemento) {
      campos.push(`<xCpl>${escape_xml(endereco.complemento)}</xCpl>`)
    }

    campos.push(`<xBairro>${escape_xml(endereco.bairro)}</xBairro>`)

    return `<end>${campos.join('')}</end>`
  }

  /** Grupo `serv`. */
  getServico(): string {
    const { nfse } = this.props

    const codigos = [`<cTribNac>${nfse.c_trib_nac}</cTribNac>`]

    if (nfse.c_trib_mun) {
      codigos.push(`<cTribMun>${nfse.c_trib_mun}</cTribMun>`)
    }
    if (nfse.c_nbs) {
      codigos.push(`<cNBS>${nfse.c_nbs}</cNBS>`)
    }

    codigos.push(`<xDescServ>${escape_xml(nfse.x_desc_serv)}</xDescServ>`)

    const campos = [
      `<locPrest><cLocPrestacao>${nfse.c_loc_prestacao}</cLocPrestacao></locPrest>`,
      `<cServ>${codigos.join('')}</cServ>`,
    ]

    if (nfse.x_inf_comp) {
      const texto = escape_xml(nfse.x_inf_comp)
      campos.push(`<infoCompl><xInfComp>${texto}</xInfComp></infoCompl>`)
    }

    return `<serv>${campos.join('')}</serv>`
  }

  /** Grupo `valores`: valor do serviço, descontos e tributação. */
  getValores(): string {
    const { nfse } = this.props

    const campos = [
      `<vServPrest><vServ>${nfse.v_serv.toFixed(2)}</vServ></vServPrest>`,
    ]

    // Campos com valor zero não são informados.
    if (nfse.v_desc_incond || nfse.v_desc_cond) {
      const descontos: string[] = []

      if (nfse.v_desc_incond) {
        descontos.push(
          `<vDescIncond>${nfse.v_desc_incond.toFixed(2)}</vDescIncond>`
        )
      }
      if (nfse.v_desc_cond) {
        descontos.push(`<vDescCond>${nfse.v_desc_cond.toFixed(2)}</vDescCond>`)
      }

      campos.push(`<vDescCondIncond>${descontos.join('')}</vDescCondIncond>`)
    }

    const trib_mun = [
      `<tribISSQN>${nfse.trib_issqn}</tribISSQN>`,
      `<tpRetISSQN>${nfse.tp_ret_issqn}</tpRetISSQN>`,
    ]

    if (nfse.p_aliq !== undefined) {
      trib_mun.push(`<pAliq>${nfse.p_aliq.toFixed(2)}</pAliq>`)
    }

    const trib = [
      `<tribMun>${trib_mun.join('')}</tribMun>`,
      this.getTotalTributos(nfse.tot_trib),
    ]

    campos.push(`<trib>${trib.join('')}</trib>`)

    return `<valores>${campos.join('')}</valores>`
  }

  /** Grupo `totTrib`: sem valores estimados (Decreto 8.264/2014). */
  getTotalTributos(tot_trib: NFSeTotTrib): string {
    if ('p_tot_trib_sn' in tot_trib) {
      return `<totTrib><pTotTribSN>${tot_trib.p_tot_trib_sn.toFixed(2)}</pTotTribSN></totTrib>`
    }

    return `<totTrib><indTotTrib>${tot_trib.ind_tot_trib}</indTotTrib></totTrib>`
  }

  /**
   * Assinatura XML da tag `infDPS`: enveloped, RSA-SHA1 e SHA-1, só com o
   * certificado do emitente (manual integrado, padrões técnicos). Como o XML é
   * gerado sem espaços, a forma canônica é o próprio texto com o namespace
   * declarado na tag assinada.
   */
  assinar(inf_dps: string, id: string): string {
    const { chave_privada, certificado: certificado_pem } = this.props

    if (!chave_privada || !certificado_pem) {
      return ''
    }

    const inf_dps_canonico = inf_dps.replace(
      '<infDPS ',
      `<infDPS xmlns="${NAMESPACE_NFSE}" `
    )
    const digest = createHash('sha1').update(inf_dps_canonico).digest('base64')

    const signed_info = [
      '<SignedInfo>',
      `<CanonicalizationMethod Algorithm="${C14N}"></CanonicalizationMethod>`,
      `<SignatureMethod Algorithm="${NAMESPACE_ASSINATURA}rsa-sha1"></SignatureMethod>`,
      `<Reference URI="#${id}">`,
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
      .sign(chave_privada, 'base64')

    const certificado = new X509Certificate(certificado_pem).raw.toString(
      'base64'
    )

    return [
      `<Signature xmlns="${NAMESPACE_ASSINATURA}">`,
      signed_info,
      `<SignatureValue>${assinatura}</SignatureValue>`,
      `<KeyInfo><X509Data><X509Certificate>${certificado}</X509Certificate></X509Data></KeyInfo>`,
      '</Signature>',
    ].join('')
  }
}
