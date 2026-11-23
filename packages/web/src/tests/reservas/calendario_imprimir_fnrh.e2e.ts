import { expect, test } from '@playwright/test'
import {
  abrir_calendario,
  barra_de,
  QUARTO_102_ID,
} from '../utils/calendario_reservas'

test.describe('Calendário: imprimir fichas FNRH pelo check-in (US1)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().addInitScript(() => {
      ;(window as unknown as { __impressoes: number }).__impressoes = 0
      window.print = () => {
        ;(window as unknown as { __impressoes: number }).__impressoes += 1
      }
    })
    await abrir_calendario(page)
  })

  test('abre as fichas em nova aba, imprime uma vez e mantém o check-in intacto', async ({
    page,
  }) => {
    await barra_de(page, QUARTO_102_ID, '2026-12-02').click()
    await page.getByRole('button', { name: 'Check-in' }).click()
    const dialog = page.getByRole('dialog', { name: 'Confirmar check-in' })

    const [nova_aba] = await Promise.all([
      page.context().waitForEvent('page'),
      dialog.getByRole('button', { name: 'Imprimir fichas FNRH' }).click(),
    ])

    await expect(nova_aba).toHaveURL(
      /\/reservas\/reserva-102\/fnrh\/impressao$/
    )
    const fichas = nova_aba.getByRole('article')
    await expect(fichas).toHaveCount(2)
    await expect(
      nova_aba.getByRole('article', { name: 'Ficha FNRH - Hóspede 1 de 2' })
    ).toBeVisible()
    await expect(
      nova_aba.getByRole('article', { name: 'Ficha FNRH - Hóspede 2 de 2' })
    ).toBeVisible()
    for (const indice of [0, 1]) {
      const ficha = fichas.nth(indice)
      await expect(
        ficha.getByRole('img', { name: 'Pousada Mar Azul' })
      ).toBeVisible()
      await expect(
        ficha.getByRole('heading', {
          name: 'FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES',
        })
      ).toBeVisible()
      await expect(
        ficha.getByRole('group', { name: 'Nome completo - Full name' })
      ).toBeVisible()
      await expect(ficha.getByRole('table')).toHaveCount(0)
    }
    await expect(fichas.nth(1).getByText('Carlos Lima')).toBeVisible()
    await expect
      .poll(() =>
        nova_aba.evaluate(
          () => (window as unknown as { __impressoes: number }).__impressoes
        )
      )
      .toBe(1)
    await expect(nova_aba.getByRole('navigation')).toHaveCount(0)

    // Largura da área útil A4 (186mm ≈ 703px) para o texto quebrar como no papel.
    await nova_aba.setViewportSize({ width: 703, height: 1123 })
    await nova_aba.emulateMedia({ media: 'print' })
    for (const indice of [0, 1]) {
      const sobra = await fichas
        .nth(indice)
        .evaluate(el => el.scrollHeight - el.clientHeight)
      expect(sobra).toBeLessThanOrEqual(0)
    }
    await expect(
      nova_aba.getByRole('button', { name: 'Imprimir' })
    ).toBeHidden()

    await expect(dialog).toBeVisible()
    await expect(
      barra_de(page, QUARTO_102_ID, '2026-12-02')
    ).not.toHaveAttribute('data-status', 'check_in')
  })

  test('gera exatamente uma página A4 por ficha, sem página extra', async ({
    page,
  }) => {
    await barra_de(page, QUARTO_102_ID, '2026-12-02').click()
    await page.getByRole('button', { name: 'Check-in' }).click()
    const dialog = page.getByRole('dialog', { name: 'Confirmar check-in' })
    const [nova_aba] = await Promise.all([
      page.context().waitForEvent('page'),
      dialog.getByRole('button', { name: 'Imprimir fichas FNRH' }).click(),
    ])
    await expect(nova_aba.getByRole('article')).toHaveCount(2)

    const pdf = await nova_aba.pdf({ preferCSSPageSize: true })

    const paginas = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)
    expect(paginas).toHaveLength(2)
  })
})
