import { expect, test } from '@playwright/test'
import { E2E_ACCEPTS_PETS_KEY } from '../../mocks/hotel_configuracao/hotel_configuracao_e2e_handlers'
import { login_as_staff } from '../utils/login_as_staff'

function hotel_accepts_pets(value: boolean) {
  return async ({ page }: { page: import('@playwright/test').Page }) => {
    await page.addInitScript(
      ([key, v]) => sessionStorage.setItem(key, v),
      [E2E_ACCEPTS_PETS_KEY, String(value)]
    )
  }
}

test.describe('Nova reserva - pets e rótulo de crianças (web)', () => {
  test.describe('US1 - hotel que não aceita pets', () => {
    test.beforeEach(hotel_accepts_pets(false))
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page)
    })

    test('não mostra o campo de pets e mostra a idade de gratuidade das crianças', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')

      await expect(
        page.getByLabel('Crianças (grátis até 7 anos)')
      ).toBeVisible()
      await expect(page.getByLabel(/pets/i)).toHaveCount(0)
    })
  })

  test.describe('US1 - hotel que aceita pets', () => {
    test.beforeEach(hotel_accepts_pets(true))
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page)
    })

    test('mostra o campo de pets', async ({ page }) => {
      await page.goto('/reservas/nova')

      await expect(page.getByLabel('Pets (opcional)')).toBeVisible()
      await expect(
        page.getByLabel('Crianças (grátis até 7 anos)')
      ).toBeVisible()
    })
  })
})
