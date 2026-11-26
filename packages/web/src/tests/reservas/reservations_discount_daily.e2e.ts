import { expect, test } from '@playwright/test'
import {
  discount_fields,
  open_new_reservation_until_grid,
} from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

// Master account: no discount limit, so these flows never open the modal.
test.describe('Nova reserva - grid de diárias e desconto geral (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page, 'master@example.com')
  })

  test.describe('US2 - grid de diárias com desconto por diária', () => {
    test('mostra uma linha por diária com tarifário, período, bruto e líquido', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await expect(page.getByRole('heading', { name: 'Diárias' })).toBeVisible()
      for (const column of [
        'Tarifário',
        'Início (diária)',
        'Término (diária)',
        'Vl. bruto (R$)',
        'Desc. (%)',
        'Vl. líquido (R$)',
      ]) {
        await expect(
          page.getByRole('columnheader', { name: column })
        ).toBeVisible()
      }
      const rows = page.getByRole('row')
      await expect(rows).toHaveCount(4) // header + 3 nights
      await expect(rows.nth(1)).toContainText('Tarifa Fim de Ano')
      await expect(rows.nth(1)).toContainText('01/12/2026')
      await expect(rows.nth(1)).toContainText('02/12/2026')
    })

    test('editar o desconto de uma diária recalcula o líquido dela', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).nth(1).fill('10')

      await expect(page.getByRole('row').nth(2)).toContainText('R$ 270,00')
      await expect(page.getByRole('row').nth(1)).toContainText('R$ 300,00')
    })

    test('não aceita desconto fora de 0-100 e bloqueia o envio', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).first().fill('150')
      await page.getByLabel('Nome Completo *').fill('Maria Souza')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(page.getByText(/entre 0 e 100/i)).toBeVisible()
      await expect(page).toHaveURL(/\/reservas\/nova$/)
    })
  })

  test.describe('US3 - desconto geral e cupom', () => {
    test('desconto geral em % sobrescreve todas as diárias', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)
      await discount_fields(page).first().fill('50')

      await page.getByLabel('Desconto geral').fill('10')

      for (const field of await discount_fields(page).all()) {
        await expect(field).toHaveValue('10')
      }
    })

    test('editar diárias atualiza o geral com a média', async ({ page }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).nth(0).fill('10')
      await discount_fields(page).nth(1).fill('20')

      await expect(page.getByLabel('Desconto geral')).toHaveValue('10')
    })

    test('desconto geral em R$ distribui proporcionalmente entre as diárias', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await page.getByRole('button', { name: 'R$' }).click()
      await page.getByLabel('Desconto geral').fill('90')

      for (const field of await discount_fields(page).all()) {
        await expect(field).toHaveValue('10')
      }
    })

    test('valor em R$ maior que o bruto mostra erro e bloqueia o envio', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await page.getByRole('button', { name: 'R$' }).click()
      await page.getByLabel('Desconto geral').fill('900.01')
      await page.getByLabel('Nome Completo *').fill('Maria Souza')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(
        page.getByText(/excede|maior que o valor bruto/i)
      ).toBeVisible()
      await expect(page).toHaveURL(/\/reservas\/nova$/)
    })

    test('o cupom fica ao lado do desconto geral, depois do grid', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      const table = await page.getByRole('table').boundingBox()
      const coupon = await page.getByLabel('Cupom de desconto').boundingBox()
      const general = await page.getByLabel('Desconto geral').boundingBox()
      expect(coupon?.y ?? 0).toBeGreaterThan(
        (table?.y ?? 0) + (table?.height ?? 0) - 1
      )
      expect(Math.abs((coupon?.y ?? 0) - (general?.y ?? 0))).toBeLessThan(80)
    })

    test('salva a reserva com os descontos informados', async ({ page }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).nth(1).fill('10')
      await page.getByLabel('Cupom de desconto').fill('VERAO10')
      await page.getByLabel('Nome Completo *').fill('Maria Souza')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(page.getByText(/cadastrada com sucesso/i)).toBeVisible()
    })
  })
})
