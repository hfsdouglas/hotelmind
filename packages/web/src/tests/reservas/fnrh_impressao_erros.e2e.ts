import { expect, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

async function contar_impressoes(page: import('@playwright/test').Page) {
  return page.evaluate(
    () => (window as unknown as { __impressoes: number }).__impressoes
  )
}

test.describe('Impressão das fichas FNRH: erros e acesso (US3)', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().addInitScript(() => {
      ;(window as unknown as { __impressoes: number }).__impressoes = 0
      window.print = () => {
        ;(window as unknown as { __impressoes: number }).__impressoes += 1
      }
    })
  })

  test('mostra "Reserva não encontrada" para reserva de outro hotel sem imprimir', async ({
    page,
  }) => {
    await login_as_staff(page)

    await page.goto('/reservas/reserva-de-outro-hotel/fnrh/impressao')

    await expect(page.getByText('Reserva não encontrada')).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(0)
    expect(await contar_impressoes(page)).toBe(0)
  })

  test('mostra aviso para reserva sem hóspedes sem imprimir', async ({
    page,
  }) => {
    await login_as_staff(page)

    await page.goto('/reservas/reserva-sem-hospedes/fnrh/impressao')

    await expect(
      page.getByText('Nenhuma ficha FNRH cadastrada para esta reserva')
    ).toBeVisible()
    expect(await contar_impressoes(page)).toBe(0)
  })

  test('redireciona para o login sem sessão', async ({ browser }) => {
    const contexto = await browser.newContext()
    const page = await contexto.newPage()

    await page.goto('/reservas/reserva-102/fnrh/impressao')

    await expect(page).toHaveURL(/\/login$/)
    await contexto.close()
  })
})
