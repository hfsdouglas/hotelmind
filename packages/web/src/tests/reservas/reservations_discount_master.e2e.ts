import { expect, test } from '@playwright/test'
import {
  discount_fields,
  open_new_reservation_until_grid,
} from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

test.describe('Nova reserva - master e permissão ilimitada dispensam o limite (web)', () => {
  test.describe('US6 - usuário master', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'master@example.com')
    })

    test('aplica 90% sem abrir o modal e salva a reserva', async ({ page }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).first().fill('90')
      await page.getByLabel('Nome Completo *').click()
      await expect(page.getByRole('dialog')).toHaveCount(0)

      await page.getByLabel('Nome Completo *').fill('Maria Souza')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByText(/cadastrada com sucesso/i)).toBeVisible()
    })
  })

  test.describe('US6 - usuário com permissão de desconto ilimitado', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'ilimitado@example.com')
    })

    test('aplica 90% no desconto geral sem abrir o modal', async ({ page }) => {
      await open_new_reservation_until_grid(page)

      await page.getByLabel('Desconto geral').fill('90')
      await page.getByLabel('Nome Completo *').click()

      await expect(page.getByRole('dialog')).toHaveCount(0)
      for (const field of await discount_fields(page).all()) {
        await expect(field).toHaveValue('90')
      }
    })
  })

  test.describe('isolamento entre hotéis', () => {
    test('usuário comum só vê masters do próprio hotel no modal de liberação', async ({
      page,
    }) => {
      await login_as_staff(page, 'limitado@example.com')
      await open_new_reservation_until_grid(page)
      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()

      await page
        .getByRole('dialog')
        .getByRole('combobox', { name: /usuário master/i })
        .click()

      await expect(
        page.getByRole('option', { name: 'Mario do Outro Hotel' })
      ).toHaveCount(0)
      await expect(page.getByRole('option')).toHaveCount(2)
    })
  })
})
