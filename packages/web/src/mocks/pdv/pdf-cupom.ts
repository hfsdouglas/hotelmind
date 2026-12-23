// MOCK: o PDF de verdade virá pronto da API do PDV.

/** 80 mm de largura, em pontos. */
const LARGURA = 227
const MARGEM = 12
/** Todo caractere em Courier ocupa 60% do tamanho da fonte. */
const PROPORCAO = 0.6
const RECUO = 10
const CINZA = 0.42
const QR_MODULOS = 21
const QR_MODULO = 3

export interface EstiloTexto {
  negrito?: boolean
  cinza?: boolean
  destaque?: boolean
}

export type BlocoCupom =
  | ({
      tipo: 'texto'
      texto: string
      centro?: boolean
      recuo?: boolean
      /** Sublinha de um item (adicional ou observação). */
      seta?: boolean
    } & EstiloTexto)
  | ({ tipo: 'linha'; esquerda: string; direita?: string } & EstiloTexto)
  | { tipo: 'assinatura'; rotulo: string; legenda: string }
  | { tipo: 'qr'; valor: string }
  | { tipo: 'divisor' }
  | { tipo: 'espaco' }

/** Escapa os delimitadores de texto e troca o que não existe em Latin-1. */
function escapar(texto: string): string {
  return texto.replace(/[^ -~\u00a0-\u00ff]/g, '-').replace(/[\\()]/g, '\\$&')
}

function quebrar(texto: string, colunas: number): string[] {
  const linhas: string[] = []
  let atual = ''
  for (const palavra of texto.split(' ')) {
    const candidata = atual ? `${atual} ${palavra}` : palavra
    if (candidata.length <= colunas) {
      atual = candidata
      continue
    }
    if (atual) linhas.push(atual)
    atual = palavra
  }
  linhas.push(atual)
  return linhas
}

function bits_do_qr(valor: string): boolean[] {
  let estado = 2166136261
  for (const caractere of valor) {
    estado = Math.imul(estado ^ caractere.charCodeAt(0), 16777619) >>> 0
  }
  return Array.from({ length: QR_MODULOS * QR_MODULOS }, () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0
    return estado >>> 28 > 7
  })
}

/** Quadrados dos três cantos; `null` fora deles. */
function canto_do_qr(x: number, y: number): boolean | null {
  const inicio_oposto = QR_MODULOS - 7
  const perto = (v: number) => v <= 7
  const longe = (v: number) => v >= inicio_oposto
  const no_canto =
    (perto(x) && perto(y)) || (longe(x) && perto(y)) || (perto(x) && longe(y))
  if (!no_canto) return null

  const cx = longe(x) ? x - inicio_oposto : x
  const cy = longe(y) ? y - inicio_oposto : y
  if (cx > 6 || cy > 6) return false
  const anel = cx === 0 || cx === 6 || cy === 0 || cy === 6
  const miolo = cx >= 2 && cx <= 4 && cy >= 2 && cy <= 4
  return anel || miolo
}

/**
 * Desenha os blocos de cima para baixo. A altura da página só é conhecida no
 * fim, então `y` é medido a partir do topo (negativo) e o conteúdo é
 * deslocado de uma vez.
 */
function desenhar(blocos: BlocoCupom[], tamanho_base: number) {
  const comandos: string[] = []
  let y = -MARGEM

  function escrever(texto: string, x: number, estilo: EstiloTexto) {
    const tamanho = tamanho_base + (estilo.destaque ? 1 : 0)
    const fonte = estilo.negrito ? '/F2' : '/F1'
    const cor = estilo.cinza ? CINZA : 0
    comandos.push(
      `BT ${fonte} ${tamanho} Tf ${cor} g ${x} ${y} Td (${escapar(texto)}) Tj ET`
    )
  }

  function largura_de(texto: string, estilo: EstiloTexto) {
    const tamanho = tamanho_base + (estilo.destaque ? 1 : 0)
    return texto.length * tamanho * PROPORCAO
  }

  function colunas(largura: number, estilo: EstiloTexto) {
    return Math.floor(largura / largura_de(' ', estilo))
  }

  function tracar(x1: number, y1: number, x2: number, y2: number) {
    comandos.push(`${x1} ${y1} m ${x2} ${y2} l S`)
  }

  const altura_linha = tamanho_base + 4

  for (const bloco of blocos) {
    if (bloco.tipo === 'espaco') {
      y -= 3
    } else if (bloco.tipo === 'divisor') {
      y -= 8
      comandos.push('q 0.65 G 0.7 w [3 2] 0 d')
      tracar(MARGEM, y, LARGURA - MARGEM, y)
      comandos.push('Q')
      y -= 4
    } else if (bloco.tipo === 'texto') {
      const recuo = (bloco.recuo ? RECUO : 0) + (bloco.seta ? RECUO : 0)
      const disponivel = LARGURA - MARGEM * 2 - recuo
      const linhas = quebrar(bloco.texto, colunas(disponivel, bloco))
      linhas.forEach((linha, i) => {
        y -= altura_linha
        if (bloco.seta && i === 0) {
          const x = MARGEM + recuo - RECUO
          comandos.push('q 0.3 G 0.7 w')
          tracar(x + 1, y + 7, x + 1, y + 2)
          tracar(x + 1, y + 2, x + 7, y + 2)
          tracar(x + 5, y + 4, x + 7, y + 2)
          tracar(x + 5, y, x + 7, y + 2)
          comandos.push('Q')
        }
        const x = bloco.centro
          ? (LARGURA - largura_de(linha, bloco)) / 2
          : MARGEM + recuo
        escrever(linha, x, bloco)
      })
    } else if (bloco.tipo === 'linha') {
      const direita = bloco.direita ?? ''
      const reservado = direita ? largura_de(`${direita}  `, bloco) : 0
      const disponivel = LARGURA - MARGEM * 2 - reservado
      const linhas = quebrar(bloco.esquerda, colunas(disponivel, bloco))
      linhas.forEach((linha, i) => {
        y -= altura_linha
        escrever(linha, MARGEM, bloco)
        if (direita && i === 0) {
          const x = LARGURA - MARGEM - largura_de(direita, bloco)
          escrever(direita, x, bloco)
        }
      })
    } else if (bloco.tipo === 'assinatura') {
      y -= 28
      comandos.push('q 0.4 G 0.7 w')
      tracar(MARGEM, y, LARGURA - MARGEM, y)
      comandos.push('Q')
      for (const [texto, estilo] of [
        [bloco.rotulo, { negrito: true }],
        [bloco.legenda, { cinza: true }],
      ] as const) {
        y -= altura_linha
        escrever(texto, (LARGURA - largura_de(texto, estilo)) / 2, estilo)
      }
    } else {
      const bits = bits_do_qr(bloco.valor)
      const inicio_x = (LARGURA - QR_MODULOS * QR_MODULO) / 2
      y -= 6
      comandos.push('0 g')
      for (let linha = 0; linha < QR_MODULOS; linha++) {
        y -= QR_MODULO
        for (let coluna = 0; coluna < QR_MODULOS; coluna++) {
          const preenchido =
            canto_do_qr(coluna, linha) ?? bits[linha * QR_MODULOS + coluna]
          if (!preenchido) continue
          const x = inicio_x + coluna * QR_MODULO
          comandos.push(`${x} ${y} ${QR_MODULO} ${QR_MODULO} re f`)
        }
      }
      y -= 2
    }
  }

  return { comandos, altura: MARGEM - y }
}

/** Monta um PDF de uma página, em Courier, e devolve em base64. */
export function gerar_pdf_cupom(
  blocos: BlocoCupom[],
  tamanho_base = 8
): string {
  const { comandos, altura } = desenhar(blocos, tamanho_base)
  const conteudo = `q 1 0 0 1 0 ${altura} cm\n${comandos.join('\n')}\nQ`
  const fonte = (nome: string) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${nome} /Encoding /WinAnsiEncoding >>`
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${altura}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    fonte('Courier'),
    fonte('Courier-Bold'),
    `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
  ]

  let pdf = '%PDF-1.4\n'
  const posicoes = objetos.map((objeto, i) => {
    const posicao = pdf.length
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`
    return posicao
  })
  const inicio_xref = pdf.length
  const entradas = posicoes
    .map(posicao => `${String(posicao).padStart(10, '0')} 00000 n \n`)
    .join('')
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${entradas}`
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicio_xref}\n%%EOF`
  return btoa(pdf)
}
