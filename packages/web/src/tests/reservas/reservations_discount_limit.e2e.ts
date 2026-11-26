import { expect, test } from '@playwright/test'
import { VALID_MASTER_PASSWORD } from '../../mocks/auth/discount_authorization_handlers'
import {
  discount_fields,
  open_new_reservation_until_grid,
  release_with_master,
} from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

// "limitado@example.com" belongs to a group with Limite Desc. = 10%.
test.describe('Nova reserva - limite de desconto e liberação por master (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page, 'limitado@example.com')
  })

  test.describe('US5 - modal ao exceder o limite', () => {
    test('abre o modal com o limite e o desconto informado ao sair dos campos de desconto', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()

      const dialog = page.getByRole('dialog')
      await expect(dialog).toContainText('10%')
      await expect(dialog).toContainText('25%')
    })

    test('não abre o modal ao mover o foco entre os campos de desconto', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).first().fill('25')
      await discount_fields(page).nth(1).click()
      await page.getByLabel('Desconto geral').click()

      await expect(page.getByRole('dialog')).toHaveCount(0)
    })

    test('não abre o modal para desconto exatamente no limite', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)

      await discount_fields(page).first().fill('10')
      await page.getByLabel('Nome Completo *').click()

      await expect(page.getByRole('dialog')).toHaveCount(0)
    })

    test('lista apenas os usuários master do hotel no select', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)
      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()

      await page
        .getByRole('dialog')
        .getByRole('combobox', { name: /usuário master/i })
        .click()

      await expect(page.getByRole('option')).toHaveText([
        'Maria Gerente',
        'Carlos Diretor',
      ])
    })

    test('senha do master correta libera o desconto e a reserva é salva', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)
      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()

      await release_with_master(page, 'Maria Gerente', VALID_MASTER_PASSWORD)

      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(discount_fields(page).first()).toHaveValue('25')
      await page.getByLabel('Nome Completo *').fill('Maria Souza')
      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(page.getByText(/cadastrada com sucesso/i)).toBeVisible()
    })

    test('senha errada mantém o modal aberto com mensagem de erro', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)
      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()

      await release_with_master(page, 'Maria Gerente', 'senha-errada')

      await expect(page.getByText(/senha inválida/i)).toBeVisible()
      await expect(page.getByRole('dialog')).toBeVisible()
    })

    test('cancelar reverte o desconto para o limite', async ({ page }) => {
      await open_new_reservation_until_grid(page)
      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()

      await page.getByRole('button', { name: 'Cancelar' }).click()

      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(discount_fields(page).first()).toHaveValue('10')
    })
  })
})
