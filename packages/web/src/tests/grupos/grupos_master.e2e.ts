import { expect, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

test.describe('Grupos - campo Master (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
  })

  test.describe('US1 - definir Master ao criar um grupo', () => {
    test('cria grupo com Master Sim', async ({ page }) => {
      await page.goto('/grupos/novo')
      await expect(page.getByRole('radio', { name: 'Não' })).toBeChecked()

      await page.getByLabel('Nome *').fill('Administradores')
      await page.getByRole('radio', { name: 'Sim' }).check()
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(page.getByText('Grupo criado com sucesso.')).toBeVisible()
      await expect(page).toHaveURL(/\/grupos$/)
    })
  })

  test.describe('US2 - alterar Master ao editar um grupo', () => {
    test('altera Master de um grupo', async ({ page }) => {
      await page.goto('/grupos/novo')
      await page.getByLabel('Nome *').fill('Recepcionistas')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByText('Grupo criado com sucesso.')).toBeVisible()
      await expect(page).toHaveURL(/\/grupos$/)

      await page
        .getByRole('row', { name: /Recepcionistas/ })
        .getByRole('link')
        .click()
      await expect(page.getByRole('radio', { name: 'Não' })).toBeChecked()

      await page.getByRole('radio', { name: 'Sim' }).check()
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByText('Grupo atualizado.')).toBeVisible()
      await expect(page).toHaveURL(/\/grupos$/)

      await page
        .getByRole('row', { name: /Recepcionistas/ })
        .getByRole('link')
        .click()
      await expect(page.getByRole('radio', { name: 'Sim' })).toBeChecked()
    })
  })
})
