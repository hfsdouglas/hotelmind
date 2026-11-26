import { expect, test } from '@playwright/test'
import { OTHER_HOTEL_GROUP_ID } from '../../mocks/grupos/grupos_handlers'
import { login_as_staff } from '../utils/login_as_staff'

const PERMISSION =
  'Os usuários podem conceder desconto ilimitado no orçamento e na reserva'

test.describe('Grupos - limite de desconto e permissões (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
  })

  test.describe('US4 - definir limite e permissão no grupo', () => {
    test('o formulário de novo grupo mostra Limite Desc. com 0 e a permissão desmarcada', async ({
      page,
    }) => {
      await page.goto('/grupos/novo')

      await expect(page.getByLabel('Limite Desc. (%)')).toHaveValue('0')
      await expect(
        page.getByRole('heading', { name: 'Permissões' })
      ).toBeVisible()
      await expect(
        page.getByRole('checkbox', { name: PERMISSION })
      ).not.toBeChecked()
    })

    test('cria grupo com limite 15 e permissão e confere os valores ao reabrir', async ({
      page,
    }) => {
      await page.goto('/grupos/novo')
      await page.getByLabel('Nome *').fill('Comercial')
      await page.getByLabel('Limite Desc. (%)').fill('15')
      await page.getByRole('checkbox', { name: PERMISSION }).check()
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(page.getByText('Grupo criado com sucesso.')).toBeVisible()
      await expect(page).toHaveURL(/\/grupos$/)

      await page
        .getByRole('row', { name: /Comercial/ })
        .getByRole('link')
        .click()
      await expect(page.getByLabel('Limite Desc. (%)')).toHaveValue('15')
      await expect(
        page.getByRole('checkbox', { name: PERMISSION })
      ).toBeChecked()
    })

    test('não salva limite acima de 100 e mostra a validação', async ({
      page,
    }) => {
      await page.goto('/grupos/novo')
      await page.getByLabel('Nome *').fill('Invalido')
      await page.getByLabel('Limite Desc. (%)').fill('101')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(page.getByText(/entre 0 e 100/i)).toBeVisible()
      await expect(page).toHaveURL(/\/grupos\/novo$/)
    })
  })

  test.describe('isolamento entre hotéis', () => {
    test('um grupo de outro hotel não pode ser editado', async ({ page }) => {
      await page.goto(`/grupos/${OTHER_HOTEL_GROUP_ID}/editar`)

      await expect(page.getByLabel('Limite Desc. (%)')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Salvar' })).toHaveCount(0)
    })
  })
})
