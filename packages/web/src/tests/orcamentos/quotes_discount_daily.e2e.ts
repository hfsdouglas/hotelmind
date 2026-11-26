import { expect, test } from '@playwright/test'
import {
  discount_fields,
  open_new_quote_until_grid,
} from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

// Master account: no discount limit, so these flows never open the modal.
test.describe('Novo orçamento - grid de diárias e desconto geral (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page, 'master@example.com')
  })

  test('mostra uma linha por diária e o cupom depois do grid', async ({
    page,
  }) => {
    await open_new_quote_until_grid(page)

    await expect(page.getByRole('heading', { name: 'Diárias' })).toBeVisible()
    await expect(page.getByRole('row')).toHaveCount(4) // header + 3 nights
    const table = await page.getByRole('table').boundingBox()
    const coupon = await page.getByLabel('Cupom de desconto').boundingBox()
    expect(coupon?.y ?? 0).toBeGreaterThan(
      (table?.y ?? 0) + (table?.height ?? 0) - 1
    )
  })

  test('editar o desconto de uma diária recalcula o líquido dela', async ({
    page,
  }) => {
    await open_new_quote_until_grid(page)

    await discount_fields(page).nth(1).fill('10')

    await expect(page.getByRole('row').nth(2)).toContainText('R$ 270,00')
  })

  test('desconto geral em % sobrescreve as diárias e em R$ distribui proporcionalmente', async ({
    page,
  }) => {
    await open_new_quote_until_grid(page)

    await page.getByLabel('Desconto geral').fill('10')
    for (const field of await discount_fields(page).all()) {
      await expect(field).toHaveValue('10')
    }

    await page.getByRole('button', { name: 'R$' }).click()
    await page.getByLabel('Desconto geral').fill('180')
    for (const field of await discount_fields(page).all()) {
      await expect(field).toHaveValue('20')
    }
  })

  test('valor em R$ maior que o bruto mostra erro e bloqueia o envio', async ({
    page,
  }) => {
    await open_new_quote_until_grid(page)

    await page.getByRole('button', { name: 'R$' }).click()
    await page.getByLabel('Desconto geral').fill('900.01')
    await page.getByLabel('Nome Completo *').fill('Mariana Costa')
    await page.getByLabel('Celular / WhatsApp *').fill('11999998888')
    await page.getByLabel('E-mail *').fill('mariana@exemplo.com')
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(
      page.getByText(/excede|maior que o valor bruto/i)
    ).toBeVisible()
    await expect(page).toHaveURL(/\/reservas\/orcamentos\/novo$/)
  })

  test('gera o orçamento com os descontos informados', async ({ page }) => {
    await open_new_quote_until_grid(page)

    await discount_fields(page).nth(1).fill('10')
    await page.getByLabel('Cupom de desconto').fill('VERAO10')
    await page.getByLabel('Nome Completo *').fill('Mariana Costa')
    await page.getByLabel('Celular / WhatsApp *').fill('11999998888')
    await page.getByLabel('E-mail *').fill('mariana@exemplo.com')
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('Orçamento gerado com sucesso!')).toBeVisible()
  })
})
