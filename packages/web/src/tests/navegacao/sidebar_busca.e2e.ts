import { expect, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

test.describe('Busca no menu lateral', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
    await page.getByRole('button', { name: 'Menu' }).click()
  })

  test('filtra o menu ao digitar, navega e limpa o termo', async ({ page }) => {
    const busca = page.getByRole('searchbox', { name: 'Filtrar menu' })

    await busca.fill('calend')

    await expect(page.getByRole('link', { name: 'Calendário' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Orçamentos' })).toBeHidden()

    await page.getByRole('link', { name: 'Calendário' }).click()
    await expect(page).toHaveURL(/\/reservas\/calendario/)

    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(busca).toHaveValue('')
    await expect(page.getByRole('button', { name: 'Reservas' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Comercial' })).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Configurações' })
    ).toBeVisible()
  })

  test('mostra estado vazio e restaura o menu com Esc', async ({ page }) => {
    const busca = page.getByRole('searchbox', { name: 'Filtrar menu' })

    await busca.fill('xyz')
    await expect(page.getByText('Nenhum item encontrado')).toBeVisible()

    await busca.press('Escape')

    await expect(busca).toHaveValue('')
    await expect(page.getByRole('button', { name: 'Reservas' })).toBeVisible()
  })
})
