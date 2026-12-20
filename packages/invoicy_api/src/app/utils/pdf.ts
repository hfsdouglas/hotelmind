import puppeteer from 'puppeteer'

// Bobina de 80mm; o mínimo do Manual do DANFE NFC-e (item 3.3) é 56mm.
const LARGURA_PAPEL = '80mm'
// Margem mínima do mesmo item.
const MARGEM = '2mm'
// Área útil (76mm) e margens de cima e de baixo (4mm) em pixels, a 96 dpi.
const LARGURA_CONTEUDO_PX = 287
const MARGENS_VERTICAIS_PX = 16

/**
 * Converte um HTML em PDF para bobina, em uma única página.
 *
 * @param html - Documento HTML completo.
 * @returns O PDF codificado em base64.
 */
export async function gerar_pdf_base64(html: string): Promise<string> {
  const browser = await puppeteer.launch()

  try {
    const page = await browser.newPage()

    // A tela tem a largura do papel, para a altura medida ser a do PDF.
    await page.setViewport({ width: LARGURA_CONTEUDO_PX, height: 1 })
    await page.setContent(html, { waitUntil: 'load' })

    const altura_conteudo = await page.evaluate(
      'document.documentElement.scrollHeight'
    )
    const altura_papel = Number(altura_conteudo) + MARGENS_VERTICAIS_PX

    const pdf = await page.pdf({
      width: LARGURA_PAPEL,
      height: `${altura_papel}px`,
      margin: { top: MARGEM, right: MARGEM, bottom: MARGEM, left: MARGEM },
      printBackground: true,
    })

    const pdf_base64 = Buffer.from(pdf).toString('base64')

    return pdf_base64
  } finally {
    await browser.close()
  }
}

/**
 * Converte um HTML em PDF A4 retrato, em uma única página. O documento define
 * as próprias margens, como o DANFSe (NT 008, item 2.2).
 *
 * @param html - Documento HTML completo.
 * @returns O PDF codificado em base64.
 */
export async function gerar_pdf_a4_base64(html: string): Promise<string> {
  const browser = await puppeteer.launch()

  try {
    const page = await browser.newPage()

    await page.setContent(html, { waitUntil: 'load' })

    const pdf = await page.pdf({
      format: 'A4',
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      printBackground: true,
      preferCSSPageSize: true,
    })

    return Buffer.from(pdf).toString('base64')
  } finally {
    await browser.close()
  }
}
