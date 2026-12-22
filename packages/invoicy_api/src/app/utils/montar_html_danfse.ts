import { LOGO_NFSE } from '@/app/config/logo_nfse'
import {
  type DanfseDados,
  existe_grupo,
  ler_caminho,
} from '@/app/utils/ler_xml_danfse'
import { escape_xml } from '@/app/utils/xml'

// Anexo I da NT 008: medidas em centímetros, a partir da borda do papel.
const MARGEM = 0.3
const LARGURA = 20.4
const COLUNAS = [0.3, 5.41, 10.51, 15.62]
const LARGURA_COLUNA = 5.09
const LARGURA_DUPLA = 10.19
const ALTURA_LINHA = 0.68
const ALTURA_BLOCO_SUPRIMIDO = 0.36
const SEM_DADO = '-'

// Os dois primeiros dígitos do código IBGE do município são o código da UF.
const UF_POR_CODIGO: Record<string, string> = {
  '11': 'RO',
  '12': 'AC',
  '13': 'AM',
  '14': 'RR',
  '15': 'PA',
  '16': 'AP',
  '17': 'TO',
  '21': 'MA',
  '22': 'PI',
  '23': 'CE',
  '24': 'RN',
  '25': 'PB',
  '26': 'PE',
  '27': 'AL',
  '28': 'SE',
  '29': 'BA',
  '31': 'MG',
  '32': 'ES',
  '33': 'RJ',
  '35': 'SP',
  '41': 'PR',
  '42': 'SC',
  '43': 'RS',
  '50': 'MS',
  '51': 'MT',
  '52': 'GO',
  '53': 'DF',
}

const EMITENTE: Record<string, string> = {
  '1': 'Prestador',
  '2': 'Tomador',
  '3': 'Intermediário',
}
const SITUACAO: Record<string, string> = {
  '100': 'NFS-e Gerada',
  '102': 'NFS-e de Decisão Judicial',
  '103': 'NFS-e Avulsa',
  '107': 'NFS-e MEI',
}
const FINALIDADE: Record<string, string> = { '0': 'NFS-e regular' }
const SIMPLES_NACIONAL: Record<string, string> = {
  '1': 'Não Optante',
  '2': 'Optante - Microempreendedor Individual (MEI)',
  '3': 'Optante - Microempresa ou Empresa de Pequeno Porte (ME/EPP)',
}
const REGIME_APURACAO: Record<string, string> = {
  '1': 'Regime de apuração dos tributos federais e municipal pelo Simples Nacional',
  '2': 'Tributos federais pelo SN e ISSQN por fora do SN',
  '3': 'Tributos federais e municipal por fora do SN',
}
const REGIME_ESPECIAL: Record<string, string> = {
  '0': 'Nenhum',
  '1': 'Ato Cooperado (Cooperativa)',
  '2': 'Estimativa',
  '3': 'Microempresa Municipal',
  '4': 'Notário ou Registrador',
  '5': 'Profissional Autônomo',
  '6': 'Sociedade de Profissionais',
  '9': 'Outros',
}
const TRIBUTACAO_ISSQN: Record<string, string> = {
  '1': 'Operação Tributável',
  '2': 'Imunidade',
  '3': 'Exportação de Serviço',
  '4': 'Não Incidência',
}
const IMUNIDADE: Record<string, string> = {
  '0': 'Imunidade (tipo não informado na nota de origem)',
  '1': 'Patrimônio, renda ou serviços, uns dos outros',
  '2': 'Templos de qualquer culto',
  '3': 'Partidos políticos, sindicatos, educação e assistência social',
  '4': 'Livros, jornais, periódicos e o papel destinado a sua impressão',
  '5': 'Fonogramas e videofonogramas musicais produzidos no Brasil',
}
const SUSPENSAO: Record<string, string> = {
  '1': 'Exigibilidade Suspensa por Decisão Judicial',
  '2': 'Exigibilidade Suspensa por Processo Administrativo',
}
const BENEFICIO_MUNICIPAL: Record<string, string> = {
  '1': 'Isenção',
  '2': 'Redução da BC em %',
  '3': 'Redução da BC em R$',
  '4': 'Alíquota Diferenciada',
}
const RETENCAO_ISSQN: Record<string, string> = {
  '1': 'Não Retido',
  '2': 'Retido pelo Tomador',
  '3': 'Retido pelo Intermediário',
}
const RETENCAO_PIS_COFINS: Record<string, string> = {
  '0': 'PIS/COFINS/CSLL Não Retidos',
  '1': 'PIS/COFINS Retido',
  '2': 'PIS/COFINS Não Retido',
}

interface Celula {
  x: number
  largura: number
  rotulo: string
  valor?: string
  /** Título de bloco: fundo cinza e rótulo em caixa alta. */
  titulo?: boolean
  destaque?: boolean
  /** Bloco suprimido: texto centralizado entre duas linhas. */
  aviso?: boolean
  /** Texto corrido com respiro acima, como as informações complementares. */
  folga?: boolean
}

type Linha = Celula[]

function formatar_moeda(valor: string | undefined) {
  if (valor === undefined) return undefined

  const numero = Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  return `R$ ${numero}`
}

function formatar_percentual(valor: string | undefined) {
  if (valor === undefined) return undefined

  const numero = Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  return `${numero} %`
}

function formatar_data(valor: string | undefined) {
  return valor?.replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, '$3/$2/$1')
}

// A data e a hora saem como estão no XML, com o fuso do emitente.
function formatar_data_hora(valor: string | undefined) {
  return valor?.slice(0, 19).replace(/^(\d{4})-(\d{2})-(\d{2})T/, '$3/$2/$1 ')
}

function formatar_documento(valor: string | undefined) {
  if (valor === undefined) return undefined

  if (/^\d{11}$/.test(valor)) {
    return valor.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
  }

  if (/^[A-Z0-9]{12}\d{2}$/.test(valor)) {
    return valor.replace(
      /^([A-Z0-9]{2})([A-Z0-9]{3})([A-Z0-9]{3})([A-Z0-9]{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    )
  }

  return valor
}

function formatar_cep(valor: string | undefined) {
  return valor?.replace(/^(\d{2})(\d{3})(\d{3})$/, '$1.$2.$3')
}

function formatar_telefone(valor: string | undefined) {
  if (valor === undefined) return undefined

  return valor
    .replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3')
    .replace(/^(\d{4,5})(\d{4})$/, '$1-$2')
}

function formatar_codigo_tributacao(valor: string | undefined) {
  return valor?.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1.$2.$3')
}

function formatar_nbs(valor: string | undefined) {
  return valor?.replace(/^(\d)(\d{4})(\d{2})(\d{2})$/, '$1.$2.$3.$4')
}

// Texto acima do limite do campo termina em reticências.
function limitar(valor: string | undefined, maximo: number) {
  if (valor === undefined || valor.length <= maximo) return valor

  return `${valor.slice(0, maximo - 3)}...`
}

function descrever(tabela: Record<string, string>, codigo: string | undefined) {
  if (codigo === undefined) return undefined

  return tabela[codigo] ?? codigo
}

function juntar(partes: (string | undefined)[], separador: string) {
  const preenchidas = partes.filter(parte => parte !== undefined)

  return preenchidas.length ? preenchidas.join(separador) : undefined
}

function celula_html(
  celula: Celula,
  y: number,
  altura: number,
  rotulo_maiusculo: boolean
) {
  const rotulo = rotulo_maiusculo ? celula.rotulo.toUpperCase() : celula.rotulo
  const classes = ['celula']

  if (celula.titulo) classes.push('titulo')
  if (celula.destaque) classes.push('destaque')
  if (celula.aviso) classes.push('aviso')
  if (celula.folga) classes.push('folga')

  const estilo = `left:${celula.x}cm;top:${y}cm;width:${celula.largura}cm;height:${altura}cm`
  const valor =
    celula.valor === undefined
      ? ''
      : `<div class="valor">${escape_xml(celula.valor)}</div>`

  return `<div class="${classes.join(' ')}" style="${estilo}">${rotulo ? `<div class="rotulo">${escape_xml(rotulo)}</div>` : ''}${valor}</div>`
}

/**
 * Monta o HTML do DANFSe Padrão (NT 008, Anexo I): A4 retrato, em uma página.
 * Os campos vêm só do XML da NFS-e; o que falta sai como "-".
 *
 * @param dados - XML da NFS-e já lido.
 * @param qrcode_imagem - QR Code da consulta pública, como data URL.
 * @param preview - Marca o documento como pré-visualização, sem valor fiscal.
 */
export function montar_html_danfse(
  dados: DanfseDados,
  qrcode_imagem: string,
  preview = false
): string {
  const { inf, chave } = dados
  const ler = (caminho: string) => ler_caminho(inf, caminho)
  const dps = (caminho: string) => ler_caminho(inf, `DPS.infDPS.${caminho}`)

  // Os nomes de município que o XML traz (emissor, prestação e incidência) servem
  // para qualquer código igual a um deles; os demais saem só com o código.
  const nome_municipio = (codigo: string | undefined) => {
    if (codigo === undefined) return undefined

    const nomes: [string | undefined, string | undefined][] = [
      [dps('cLocEmi'), ler('xLocEmi')],
      [dps('serv.locPrest.cLocPrestacao'), ler('xLocPrestacao')],
      [ler('cLocIncid'), ler('xLocIncid')],
    ]
    const nome = nomes.find(([cod]) => cod === codigo)?.[1]
    const uf = UF_POR_CODIGO[codigo.slice(0, 2)]

    return nome ? juntar([nome, uf], ' / ') : codigo
  }

  const competencia = dps('dCompet') ?? ''
  const ano_competencia = Number(competencia.slice(0, 4))
  const operacao_simples = dps('prest.regTrib.opSimpNac') !== '1'
  const sem_incidencia = ['3', '4'].includes(
    dps('valores.trib.tribMun.tribISSQN') ?? ''
  )
  const destinatario_e_tomador = dps('indDest') === '0'
  const tem_ibscbs = existe_grupo(inf, 'IBSCBS')

  const linhas_html: string[] = []
  let y = MARGEM

  // Linha de células com altura própria. As colunas seguem as posições do Anexo I.
  const adicionar_linha = (
    linha: Linha,
    altura = ALTURA_LINHA,
    rotulo_maiusculo = false
  ) => {
    for (const celula of linha) {
      linhas_html.push(celula_html(celula, y, altura, rotulo_maiusculo))
    }

    // Cada bloco começa com uma linha divisória de borda a borda, desenhada
    // depois das células para não ficar escondida atrás do fundo cinza.
    if (linha[0]?.titulo && !linha[0].aviso) {
      linhas_html.push(
        `<div class="divisoria" style="top:${y}cm;left:${MARGEM}cm;width:${LARGURA}cm"></div>`
      )
    }

    y += altura
  }

  const adicionar_aviso = (texto: string) => {
    adicionar_linha(
      [
        {
          x: MARGEM,
          largura: LARGURA,
          rotulo: texto,
          titulo: true,
          aviso: true,
        },
      ],
      ALTURA_BLOCO_SUPRIMIDO
    )
  }

  const col = (indice: number, rotulo: string, valor?: string): Celula => ({
    x: COLUNAS[indice],
    largura: LARGURA_COLUNA,
    rotulo,
    valor: valor ?? SEM_DADO,
  })

  const dupla = (indice: number, rotulo: string, valor?: string): Celula => ({
    x: COLUNAS[indice],
    largura: LARGURA_DUPLA,
    rotulo,
    valor: valor ?? SEM_DADO,
  })

  const titulo = (rotulo: string): Celula => ({
    x: COLUNAS[0],
    largura: LARGURA_COLUNA,
    rotulo,
    titulo: true,
  })

  // Linha cujos campos todos estão sem dado pode ser suprimida (nota 6).
  const todos_vazios = (linha: Celula[]) =>
    linha.every(c => c.titulo || c.valor === SEM_DADO)

  const adicionar_linha_opcional = (linha: Linha) => {
    if (!todos_vazios(linha)) adicionar_linha(linha)
  }

  // Cabeçalho
  const municipio_emitente = juntar(
    [ler('xLocEmi'), ler('emit.enderNac.UF')],
    ' - '
  )
  const ambiente_gerador = ler('ambGer')
  const tipo_ambiente = dps('tpAmb')
  const homologacao = dps('tpAmb') === '2'

  linhas_html.push(
    `<div class="cabecalho" style="left:${MARGEM}cm;top:${MARGEM}cm;width:${LARGURA}cm;height:1.16cm">
      <div class="logo"><div class="corte"><img src="${LOGO_NFSE}" alt="NFS-e" /></div></div>
      <div class="titulo-documento"><b>DANFSe v2.0</b><b>Documento Auxiliar da NFS-e</b>${
        preview
          ? '<b class="sem-validade">PRÉ-VISUALIZAÇÃO – SEM VALOR FISCAL</b>'
          : homologacao
            ? '<b class="sem-validade">NFS-e SEM VALIDADE JURÍDICA</b>'
            : ''
      }</div>
      <div class="ident-municipio">
        <div class="municipio">Município: ${escape_xml(municipio_emitente ?? SEM_DADO)}</div>
        <div>Ambiente Gerador: ${escape_xml(ambiente_gerador ?? SEM_DADO)}</div>
        <div>Tipo de Ambiente: ${escape_xml(tipo_ambiente ?? SEM_DADO)}</div>
      </div>
    </div>`
  )
  y += 1.16

  // Dados da NFS-e (rótulos em caixa alta e 7 pontos)
  const topo_identificacao = y
  adicionar_linha(
    [
      {
        x: COLUNAS[0],
        largura: 15.3,
        rotulo: 'Chave de Acesso da NFS-e',
        valor: chave || SEM_DADO,
      },
    ],
    0.8,
    true
  )
  adicionar_linha(
    [
      col(0, 'Número da NFS-e', ler('nNFSe')),
      col(1, 'Competência da NFS-e', formatar_data(competencia)),
      col(
        2,
        'Data e Hora da Emissão da NFS-e',
        formatar_data_hora(ler('dhProc'))
      ),
    ],
    0.72,
    true
  )
  adicionar_linha(
    [
      col(0, 'Número da DPS', dps('nDPS')),
      col(1, 'Série da DPS', dps('serie')),
      col(2, 'Data e Hora da Emissão da DPS', formatar_data_hora(dps('dhEmi'))),
    ],
    0.72,
    true
  )
  adicionar_linha(
    [
      {
        ...col(0, 'Emitente da NFS-e', descrever(EMITENTE, dps('tpEmit'))),
        destaque: true,
      },
      col(
        1,
        'Situação da NFS-e',
        limitar(descrever(SITUACAO, ler('cStat')), 40)
      ),
      col(2, 'Finalidade', limitar(descrever(FINALIDADE, dps('finNFSe')), 40)),
    ],
    0.72,
    true
  )

  // QR Code à direita da identificação
  const altura_identificacao = y - topo_identificacao

  linhas_html.push(
    `<div class="celula qr" style="left:15.6cm;top:${topo_identificacao}cm;width:5.1cm;height:${altura_identificacao}cm">
      <img src="${qrcode_imagem}" alt="QR Code" />
      <div class="complemento-qr">A autenticidade desta NFS-e pode ser verificada pela leitura deste código QR ou pela consulta da chave de acesso no portal nacional da NFS-e</div>
    </div>`
  )

  // Prestador: o prestador emitente não informa nome nem endereço na DPS; a
  // NFS-e os traz em `emit`, e o DANFSe imprime esses.
  const prest = (caminho: string) => dps(`prest.${caminho}`)
  const emit = (caminho: string) => ler(`emit.${caminho}`)
  const cmun_prestador = prest('end.endNac.cMun') ?? emit('enderNac.cMun')

  const endereco_prestador = limitar(
    juntar(
      [
        prest('end.xLgr') ?? emit('enderNac.xLgr'),
        prest('end.nro') ?? emit('enderNac.nro'),
        prest('end.xCpl') ?? emit('enderNac.xCpl'),
        prest('end.xBairro') ?? emit('enderNac.xBairro'),
      ],
      ', '
    ),
    80
  )

  adicionar_linha([
    titulo('Prestador / Fornecedor'),
    col(
      1,
      'CNPJ / CPF / NIF',
      formatar_documento(dps('prest.CNPJ') ?? dps('prest.CPF'))
    ),
    col(2, 'Indicador Municipal (Inscrição)', prest('IM') ?? emit('IM')),
    col(3, 'Telefone', formatar_telefone(prest('fone') ?? emit('fone'))),
  ])
  adicionar_linha([
    dupla(
      0,
      'Nome / Nome Empresarial',
      limitar(prest('xNome') ?? emit('xNome'), 80)
    ),
    col(
      2,
      'Município / Sigla UF',
      juntar([nome_municipio(cmun_prestador)], ' / ')
    ),
    col(
      3,
      'Código IBGE / CEP',
      juntar(
        [
          cmun_prestador,
          formatar_cep(prest('end.endNac.CEP') ?? emit('enderNac.CEP')),
        ],
        ' / '
      )
    ),
  ])
  adicionar_linha([
    dupla(0, 'Endereço', endereco_prestador),
    dupla(2, 'E-mail', limitar(prest('email') ?? emit('email'), 80)),
  ])
  adicionar_linha([
    col(
      0,
      'Simples Nacional na Data de Competência',
      limitar(descrever(SIMPLES_NACIONAL, dps('prest.regTrib.opSimpNac')), 40)
    ),
    dupla(
      1,
      'Regime de Apuração Tributária pelo SN',
      limitar(descrever(REGIME_APURACAO, dps('prest.regTrib.regApTribSN')), 80)
    ),
    ...(dps('IBSCBS.regApIBSCBSSN')
      ? [
          col(
            3,
            'Reg. Apur. Tributária pelo SN para IBS/CBS',
            descrever(REGIME_APURACAO, dps('IBSCBS.regApIBSCBSSN'))
          ),
        ]
      : []),
  ])

  // Tomador, destinatário e intermediário
  const adicionar_pessoa = (
    nome_bloco: string,
    base: string,
    inscricao: boolean
  ) => {
    const p = (caminho: string) => dps(`${base}.${caminho}`)
    const municipio =
      nome_municipio(p('end.endNac.cMun')) ?? p('end.endExt.xCidade')
    const documento = p('CNPJ') ?? p('CPF') ?? p('NIF') ?? p('cNaoNIF')

    adicionar_linha([
      titulo(nome_bloco),
      col(1, 'CNPJ / CPF / NIF', formatar_documento(documento)),
      ...(inscricao
        ? [col(2, 'Indicador Municipal (Inscrição)', p('IM'))]
        : []),
      col(3, 'Telefone', formatar_telefone(p('fone'))),
    ])
    adicionar_linha([
      dupla(0, 'Nome / Nome Empresarial', limitar(p('xNome'), 80)),
      col(2, 'Município / Sigla UF', municipio),
      col(
        3,
        'Código IBGE / CEP',
        juntar([p('end.endNac.cMun'), formatar_cep(p('end.endNac.CEP'))], ' / ')
      ),
    ])
    adicionar_linha([
      dupla(
        0,
        'Endereço',
        limitar(
          juntar(
            [p('end.xLgr'), p('end.nro'), p('end.xCpl'), p('end.xBairro')],
            ', '
          ),
          80
        )
      ),
      dupla(2, 'E-mail', limitar(p('email'), 80)),
    ])
  }

  if (existe_grupo(inf, 'DPS.infDPS.toma')) {
    adicionar_pessoa('Tomador / Adquirente', 'toma', true)
  } else {
    adicionar_aviso('TOMADOR/ADQUIRENTE DA OPERAÇÃO NÃO IDENTIFICADO NA NFS-e')
  }

  if (destinatario_e_tomador) {
    adicionar_aviso('O DESTINATÁRIO É O PRÓPRIO TOMADOR/ADQUIRENTE DA OPERAÇÃO')
  } else if (existe_grupo(inf, 'DPS.infDPS.dest')) {
    adicionar_pessoa('Destinatário da Operação', 'dest', false)
  } else {
    adicionar_aviso('DESTINATÁRIO DA OPERAÇÃO NÃO IDENTIFICADO NA NFS-e')
  }

  if (existe_grupo(inf, 'DPS.infDPS.interm')) {
    adicionar_pessoa('Intermediário da Operação', 'interm', true)
  } else {
    adicionar_aviso('INTERMEDIÁRIO DA OPERAÇÃO NÃO IDENTIFICADO NA NFS-e')
  }

  // Serviço prestado
  const codigo_tributacao = juntar(
    [
      formatar_codigo_tributacao(dps('serv.cServ.cTribNac')),
      dps('serv.cServ.cTribMun'),
    ],
    ' / '
  )
  const uf_emitente = ler('emit.enderNac.UF')
  const uf_prestacao =
    UF_POR_CODIGO[(dps('serv.locPrest.cLocPrestacao') ?? '').slice(0, 2)]
  const local_prestacao = juntar(
    [
      ler('xLocPrestacao'),
      uf_prestacao,
      dps('serv.locPrest.cPaisPrestacao') ?? SEM_DADO,
    ],
    ' / '
  )

  adicionar_linha([
    titulo('Serviço Prestado'),
    col(1, 'Código de Tributação Nacional / Municipal', codigo_tributacao),
    col(2, 'Código da NBS', formatar_nbs(dps('serv.cServ.cNBS'))),
    col(
      3,
      'Local da Prestação / Sigla UF / País',
      limitar(local_prestacao, 42)
    ),
  ])

  // Descrição do código de tributação: sem rótulo, municipal antes da nacional.
  const descricao_tributacao = limitar(
    ler('xTribMun') ?? ler('xTribNac') ?? SEM_DADO,
    170
  )

  linhas_html.push(
    `<div class="celula" style="left:${MARGEM}cm;top:${y}cm;width:${LARGURA}cm;height:0.38cm"><div class="valor">${escape_xml(descricao_tributacao ?? SEM_DADO)}</div></div>`
  )
  y += 0.38

  // Altura do texto corrido: cerca de 150 caracteres por linha de 7 pontos.
  const altura_texto = (texto: string | undefined) =>
    ALTURA_LINHA + 0.2 + Math.floor((texto?.length ?? 0) / 150) * 0.3

  const altura_descricao = altura_texto(dps('serv.cServ.xDescServ'))

  const atividade_sn = dps('serv.cServ.cAtvSN')

  if (atividade_sn !== undefined) {
    // O código da atividade só tem descrição na tabela do Simples Nacional.
    adicionar_linha(
      [
        {
          x: MARGEM,
          largura: LARGURA,
          rotulo: 'Código da Atividade do Simples Nacional',
          valor: atividade_sn,
        },
      ],
      0.55
    )
  }

  adicionar_linha(
    [
      {
        x: MARGEM,
        largura: LARGURA,
        rotulo: 'Descrição do Serviço',
        valor: limitar(dps('serv.cServ.xDescServ'), 1300) ?? SEM_DADO,
      },
    ],
    altura_descricao
  )

  // Tributação municipal (ISSQN)
  if (sem_incidencia) {
    adicionar_aviso(
      'TRIBUTAÇÃO MUNICIPAL (ISSQN) - OPERAÇÃO NÃO SUJEITA AO ISSQN'
    )
  } else {
    const municipio_incidencia = juntar(
      [ler('xLocIncid') ?? ler('xLocPrestacao'), uf_emitente, SEM_DADO],
      ' / '
    )
    const ajuste_bc = juntar(
      [
        formatar_moeda(ler('valores.vCalcAjusteBCISSQN')),
        formatar_moeda(dps('valores.vAjusteBC.vAjuste')),
      ],
      ' / '
    )
    const calculo_bm = formatar_moeda(
      ler('valores.vCalcBM') ?? dps('valores.trib.tribMun.BM.vRedBCBM')
    )

    adicionar_linha([
      {
        ...titulo('Tributação Municipal (ISSQN)'),
        valor: undefined,
      },
      col(
        1,
        'Tipo de Tributação do ISSQN',
        descrever(TRIBUTACAO_ISSQN, dps('valores.trib.tribMun.tribISSQN'))
      ),
      dupla(
        2,
        'Município / Sigla UF / País da Incidência do ISSQN',
        limitar(municipio_incidencia, 42)
      ),
    ])
    adicionar_linha_opcional([
      col(
        0,
        'Regime Especial de Tributação do ISSQN',
        dps('prest.regTrib.regEspTrib') === '0'
          ? undefined
          : descrever(REGIME_ESPECIAL, dps('prest.regTrib.regEspTrib'))
      ),
      col(
        1,
        'Tipo de Imunidade do ISSQN',
        limitar(
          descrever(IMUNIDADE, dps('valores.trib.tribMun.tpImunidade')),
          40
        )
      ),
      col(
        2,
        'Suspensão da Exigibilidade do ISSQN',
        limitar(
          descrever(SUSPENSAO, dps('valores.trib.tribMun.exigSusp.tpSusp')),
          40
        )
      ),
      col(
        3,
        'Número Processo Suspensão',
        dps('valores.trib.tribMun.exigSusp.nProcesso')
      ),
    ])
    adicionar_linha_opcional([
      col(
        0,
        'Benefício Municipal',
        descrever(BENEFICIO_MUNICIPAL, ler('valores.tpBM'))
      ),
      col(1, 'Cálculo do BM', calculo_bm),
      col(2, 'Total de Ajustes (Deduções/Reduções)', ajuste_bc),
      col(
        3,
        'Desconto Incondicionado',
        formatar_moeda(dps('valores.vDescCondIncond.vDescIncond'))
      ),
    ])
    adicionar_linha([
      col(0, 'BC ISSQN', formatar_moeda(ler('valores.vBC'))),
      col(
        1,
        'Alíquota Aplicada',
        formatar_percentual(ler('valores.pAliqAplic'))
      ),
      col(
        2,
        'Retenção do ISSQN',
        descrever(RETENCAO_ISSQN, dps('valores.trib.tribMun.tpRetISSQN'))
      ),
      col(3, 'ISSQN Apurado', formatar_moeda(ler('valores.vISSQN'))),
    ])
  }

  // Tributação federal (exceto CBS)
  const retencao_pis_cofins = dps(
    'valores.trib.tribFed.piscofins.tpRetPisCofins'
  )
  const tem_retencao_federal =
    dps('valores.trib.tribFed.vRetCSLL') !== undefined ||
    retencao_pis_cofins === '1'
  const contribuicoes_retidas = formatar_moeda(
    !tem_retencao_federal
      ? undefined
      : String(
          Number(dps('valores.trib.tribFed.vRetCSLL') ?? 0) +
            (retencao_pis_cofins === '1'
              ? Number(dps('valores.trib.tribFed.piscofins.vPis') ?? 0) +
                Number(dps('valores.trib.tribFed.piscofins.vCofins') ?? 0)
              : 0)
        )
  )

  adicionar_linha([
    titulo('Tributação Federal (exceto CBS)'),
    col(1, 'IRRF', formatar_moeda(dps('valores.trib.tribFed.vRetIRRF'))),
    col(
      2,
      'Contribuição Previdenciária - Retida',
      formatar_moeda(dps('valores.trib.tribFed.vRetCP'))
    ),
    col(3, 'Contribuições Sociais - Retidas', contribuicoes_retidas),
  ])

  // Competência até 2026 imprime o PIS e a COFINS de apuração própria (nota 7).
  if (ano_competencia <= 2026) {
    const retido = retencao_pis_cofins === '1'
    const valor_pis = retido ? '0' : dps('valores.trib.tribFed.piscofins.vPis')
    const valor_cofins = retido
      ? '0'
      : dps('valores.trib.tribFed.piscofins.vCofins')

    adicionar_linha([
      col(0, 'PIS - Débito Apuração Própria', formatar_moeda(valor_pis)),
      col(1, 'COFINS - Débito Apuração Própria', formatar_moeda(valor_cofins)),
      dupla(
        2,
        'Descrição Contrib. Sociais - Retidas',
        limitar(descrever(RETENCAO_PIS_COFINS, retencao_pis_cofins), 35)
      ),
    ])
  }

  // Tributação IBS/CBS
  const percentuais = (caminhos: string[]) =>
    juntar(
      caminhos.map(caminho => formatar_percentual(ler(caminho)) ?? SEM_DADO),
      ' / '
    )

  adicionar_linha([
    titulo('Tributação IBS / CBS'),
    col(
      1,
      'CST / cClassTrib',
      juntar(
        [
          dps('IBSCBS.valores.trib.gIBSCBS.CST'),
          dps('IBSCBS.valores.trib.gIBSCBS.cClassTrib'),
        ],
        ' / '
      )
    ),
    dupla(
      2,
      'Indicador de Operação / Código IBGE Incidência / Município Incidência / Sigla UF',
      limitar(
        juntar(
          [
            dps('IBSCBS.cIndOp'),
            dps('IBSCBS.cLocalidadeIncid'),
            ler('IBSCBS.xLocalidadeIncid'),
          ],
          ' / '
        ),
        56
      )
    ),
  ])
  adicionar_linha([
    col(
      0,
      'Exclusões e Reduções da Base de Cálculo',
      tem_ibscbs ? 'R$ 0,00' : undefined
    ),
    col(
      1,
      'Base de Cálculo Após Exclusões e Reduções',
      formatar_moeda(ler('IBSCBS.valores.vBC'))
    ),
    col(
      2,
      'Red. Alíquota IBS / Red. Alíquota CBS',
      percentuais([
        'IBSCBS.valores.uf.pRedAliq',
        'IBSCBS.valores.mun.pRedAliq',
        'IBSCBS.valores.fed.pRedAliq',
      ])
    ),
    col(
      3,
      'Alíquota - IBS UF / IBS Mun',
      percentuais(['IBSCBS.valores.uf.pIBSUF', 'IBSCBS.valores.mun.pIBSMun'])
    ),
  ])
  adicionar_linha([
    col(
      0,
      'Alíq. Efetiva Municipal - IBS',
      formatar_percentual(ler('IBSCBS.valores.mun.pAliqEfetMun'))
    ),
    col(
      1,
      'Valor Apurado Municipal - IBS',
      formatar_moeda(ler('IBSCBS.totCIBS.gIBS.gIBSMunTot.vIBSMun'))
    ),
    col(
      2,
      'Alíq. Efetiva Estadual - IBS',
      formatar_percentual(ler('IBSCBS.valores.uf.pAliqEfetUF'))
    ),
    col(
      3,
      'Valor Apurado Estadual - IBS',
      formatar_moeda(ler('IBSCBS.totCIBS.gIBS.gIBSUFTot.vIBSUF'))
    ),
  ])
  adicionar_linha([
    col(
      0,
      'Valor Total Apurado - IBS',
      formatar_moeda(ler('IBSCBS.totCIBS.gIBS.vIBSTot'))
    ),
    col(
      1,
      'Alíquota - CBS',
      formatar_percentual(ler('IBSCBS.valores.fed.pCBS'))
    ),
    col(
      2,
      'Alíquota Efetiva - CBS',
      formatar_percentual(ler('IBSCBS.valores.fed.pAliqEfetCBS'))
    ),
    col(
      3,
      'Valor Total Apurado - CBS',
      formatar_moeda(ler('IBSCBS.totCIBS.gCBS.vCBS'))
    ),
  ])

  // Simples Nacional: bloco suprimido para o prestador não optante.
  const tem_dados_sn = [
    'IBSCBS.valores.vReceitaBrutaSN',
    'IBSCBS.totCIBS.gTribSN.pIBSSN',
    'IBSCBS.totCIBS.gTribSN.vIBSSN',
    'IBSCBS.totCIBS.gTribSN.pCBSSN',
    'IBSCBS.totCIBS.gTribSN.vCBSSN',
  ].some(caminho => ler(caminho) !== undefined)

  if (operacao_simples && tem_dados_sn) {
    adicionar_linha([
      titulo('Simples Nacional'),
      col(
        1,
        'Receita Bruta no Simples Nacional',
        formatar_moeda(ler('IBSCBS.valores.vReceitaBrutaSN'))
      ),
    ])
    adicionar_linha_opcional([
      col(
        0,
        'Alíq. Total do IBS no Simples Nacional',
        formatar_percentual(ler('IBSCBS.totCIBS.gTribSN.pIBSSN'))
      ),
      col(
        1,
        'Valor Apurado do IBS no Simples Nacional',
        formatar_moeda(ler('IBSCBS.totCIBS.gTribSN.vIBSSN'))
      ),
      col(
        2,
        'Alíq. da CBS no Simples Nacional',
        formatar_percentual(ler('IBSCBS.totCIBS.gTribSN.pCBSSN'))
      ),
      col(
        3,
        'Valor Apurado da CBS no Simples Nacional',
        formatar_moeda(ler('IBSCBS.totCIBS.gTribSN.vCBSSN'))
      ),
    ])
  }

  // Valor total da NFS-e
  const total_ibscbs = tem_ibscbs
    ? formatar_moeda(
        String(
          Number(ler('IBSCBS.totCIBS.gIBS.vIBSTot') ?? 0) +
            Number(ler('IBSCBS.totCIBS.gCBS.vCBS') ?? 0)
        )
      )
    : undefined

  adicionar_linha(
    [
      titulo('Valor Total da NFS-e'),
      col(
        1,
        'Valor da Operação / Serviço',
        formatar_moeda(dps('valores.vServPrest.vServ'))
      ),
      col(
        2,
        'Desconto Incondicionado',
        formatar_moeda(dps('valores.vDescCondIncond.vDescIncond'))
      ),
      col(
        3,
        'Desconto Condicionado',
        formatar_moeda(dps('valores.vDescCondIncond.vDescCond'))
      ),
    ],
    0.72
  )
  adicionar_linha(
    [
      col(
        0,
        'Total das Retenções (ISSQN / Federais)',
        formatar_moeda(ler('valores.vTotalRet'))
      ),
      col(1, 'Valor Líquido da NFS-e', formatar_moeda(ler('valores.vLiq'))),
      col(2, 'Total do IBS/CBS', total_ibscbs),
      {
        ...col(
          3,
          'Valor Líquido da NFS-e + IBS/CBS',
          formatar_moeda(ler('IBSCBS.totCIBS.vTotNF') ?? ler('valores.vLiq'))
        ),
        destaque: true,
      },
    ],
    0.69
  )

  // Informações complementares: a linha dos totais aproximados é fixa (nota 12).
  const totais = (sufixo: string) =>
    formatar_percentual(dps(`valores.trib.totTrib.pTotTrib${sufixo}`)) ??
    formatar_percentual('0')
  const percentual_simples = formatar_percentual(
    dps('valores.trib.totTrib.pTotTribSN')
  )
  const totais_aproximados = `${
    percentual_simples && Number(dps('valores.trib.totTrib.pTotTribSN')) > 0
      ? `Alíquota no Simples Nacional: ${percentual_simples}; `
      : ''
  }Totais Aproximados dos Tributos cfe. Lei nº 12.741/2012: Federais: ${totais('Fed')}; Estaduais: ${totais('Est')}; Municipais: ${totais('Mun')};`

  const informacoes = [
    dps('serv.infoCompl.xInfComp') &&
      `Inf. Cont.: ${dps('serv.infoCompl.xInfComp')}`,
    dps('subst.chSubstda') && `NFS-e Subst.: ${dps('subst.chSubstda')}`,
    dps('serv.infoCompl.xPed') && `Núm. Ped.: ${dps('serv.infoCompl.xPed')}`,
    dps('serv.infoCompl.xOutInf') && dps('serv.infoCompl.xOutInf'),
    ler('xOutInf') && ler('xOutInf'),
  ].filter(Boolean) as string[]

  const texto_complementar = juntar(
    [limitar(informacoes.join(' | ') || undefined, 1997), totais_aproximados],
    ' | '
  )

  adicionar_linha(
    [
      {
        x: MARGEM,
        largura: LARGURA,
        rotulo: 'Informações Complementares',
        titulo: true,
      },
    ],
    0.42
  )
  adicionar_linha(
    [
      {
        x: MARGEM,
        largura: LARGURA,
        rotulo: '',
        valor: texto_complementar,
        folga: true,
      },
    ],
    altura_texto(texto_complementar)
  )

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 21cm; height: 29.7cm; }
  body { font-family: 'Microsoft Sans Serif', Arial, sans-serif; font-size: 7pt; color: #000; }
  .pagina { position: relative; width: 21cm; height: 29.7cm; overflow: hidden; }
  .borda { position: absolute; left: 0.15cm; top: 0.15cm; right: 0.15cm; bottom: 0.15cm; border: 1pt solid #000; }
  .celula { position: absolute; padding: 0.05cm 0.1cm; overflow: hidden; }
  .celula.titulo, .celula.destaque { background: #fff; }
  .celula.aviso { background: transparent; border-top: 0.5pt solid #000; border-bottom: 0.5pt solid #000; text-align: center; padding-top: 0.02cm; }
  .celula.aviso .rotulo { font-family: 'Microsoft Sans Serif', Arial, sans-serif; font-weight: normal; font-size: 7pt; text-transform: none; }
  .celula.titulo:not(.aviso) { padding-top: 0.1cm; }
  .celula.folga { padding-top: 0.3cm; }
  .divisoria { position: absolute; z-index: 2; height: 0; border-top: 0.5pt solid #000; }
  .rotulo { font-family: Arial, sans-serif; font-size: 6pt; font-weight: bold; line-height: 1.15; }
  .celula.titulo .rotulo { font-size: 7pt; text-transform: uppercase; }
  .valor { font-size: 7pt; line-height: 1.2; word-break: break-word; }
  .cabecalho { position: absolute; display: flex; align-items: center; background: #f2f2f2; }
  .logo { width: 5.1cm; padding-left: 0.2cm; }
  .logo .corte { width: 3.28cm; height: 1.0cm; overflow: hidden; }
  .logo img { height: 1.0cm; width: auto; max-width: none; mix-blend-mode: multiply; }
  .titulo-documento { width: 10.19cm; text-align: center; font-family: Arial, sans-serif; font-size: 9pt; display: flex; flex-direction: column; }
  .sem-validade { color: #f00; }
  .marca { position: absolute; top: 12cm; left: 0; width: 21cm; text-align: center; font-family: Arial, sans-serif; font-size: 60pt; font-weight: bold; color: rgba(255, 0, 0, 0.15); transform: rotate(-35deg); z-index: 5; pointer-events: none; }
  .ident-municipio { width: 5.09cm; padding-right: 0.15cm; font-size: 6pt; line-height: 1.3; }
  .ident-municipio .municipio { font-size: 8pt; }
  .qr { border: none; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding-top: 0.12cm; }
  .qr img { width: 1.95cm; height: 1.95cm; }
  .complemento-qr { font-size: 6pt; line-height: 1.15; text-align: left; margin-top: 0.08cm; width: 4.72cm; }
</style>
</head>
<body>
<div class="pagina">
<div class="borda"></div>
${linhas_html.join('\n')}
${preview ? '<div class="marca">SEM VALOR FISCAL</div>' : ''}
</div>
</body>
</html>`
}
