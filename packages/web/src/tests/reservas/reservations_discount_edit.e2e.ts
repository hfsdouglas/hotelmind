import { expect, type Page, test } from '@playwright/test'
import { VALID_MASTER_PASSWORD } from '../../mocks/auth/discount_authorization_handlers'
import {
  RESERVA_ACIMA_LIMITE_ID,
  RESERVA_DESCONTOS_ID,
} from '../../mocks/reservas/reservas_handlers'
import { discount_fields, release_with_master } from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

async function open_reservation_edit(page: Page, id: string) {
  await page.goto(`/reservas/${id}/editar`)
  await expect(page.getByRole('table')).toBeVisible()
}

test.describe('Editar reserva - grid de diárias, descontos e cupom (web)', () => {
  test.describe('história: ver descontos e cupom salvos da reserva', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'master@example.com')
    })

    test('mostra o grid preenchido, o desconto da diária e o cupom salvo', async ({
      page,
    }) => {
      await open_reservation_edit(page, RESERVA_DESCONTOS_ID)

      await expect(page.getByRole('heading', { name: 'Diárias' })).toBeVisible()
      await expect(page.getByRole('row')).toHaveCount(4)
      await expect(discount_fields(page).nth(1)).toHaveValue('10')
      await expect(page.getByRole('row').nth(2)).toContainText('R$ 270,00')
      await expect(page.getByLabel(/cupom/i)).toHaveValue('VERAO10')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 870,00')
    })
  })

  test.describe('história: corrigir o valor acordado com o hóspede', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'master@example.com')
    })

    test('altera o desconto, salva e ao voltar à edição os totais refletem a mudança', async ({
      page,
    }) => {
      await open_reservation_edit(page, RESERVA_DESCONTOS_ID)

      await discount_fields(page).nth(1).fill('5')
      await expect(page.getByRole('row').nth(2)).toContainText('R$ 285,00')
      await page.getByRole('button', { name: 'Salvar Alterações' }).click()

      await expect(page.getByText(/atualizada com sucesso/i)).toBeVisible()
      await expect(page).toHaveURL(
        new RegExp(`/reservas/${RESERVA_DESCONTOS_ID}$`)
      )
      await page.goBack()
      await expect(page.getByRole('table')).toBeVisible()
      await expect(discount_fields(page).nth(1)).toHaveValue('5')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 885,00')
    })

    test('salvar só com outra alteração mantém os descontos salvos', async ({
      page,
    }) => {
      await open_reservation_edit(page, RESERVA_DESCONTOS_ID)

      await page.getByLabel('Nome Completo *').fill('Helena Duarte Lima')
      await page.getByRole('button', { name: 'Salvar Alterações' }).click()

      await expect(page.getByText(/atualizada com sucesso/i)).toBeVisible()
      await page.goBack()
      await expect(page.getByRole('table')).toBeVisible()
      await expect(discount_fields(page).nth(1)).toHaveValue('10')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 870,00')
    })

    test('desconto geral em R$ maior que o bruto mostra erro e bloqueia o envio', async ({
      page,
    }) => {
      await open_reservation_edit(page, RESERVA_DESCONTOS_ID)

      await page
        .getByLabel('Tipo do desconto geral')
        .getByRole('button', { name: 'R$', exact: true })
        .click()
      await page.getByLabel('Desconto geral', { exact: true }).fill('900.01')
      await page.getByRole('button', { name: 'Salvar Alterações' }).click()

      await expect(
        page.getByText('O desconto excede o valor bruto total.')
      ).toBeVisible()
      await expect(page).toHaveURL(/\/editar$/)
    })
  })

  test.describe('história: usuário com limite de desconto', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'limitado@example.com')
    })

    test('desconto salvo acima do limite não abre o modal e salva sem autorização', async ({
      page,
    }) => {
      await open_reservation_edit(page, RESERVA_ACIMA_LIMITE_ID)

      await discount_fields(page).nth(1).click()
      await page.getByLabel('Nome Completo *').click()
      await expect(page.getByRole('dialog')).toHaveCount(0)

      await page.getByRole('button', { name: 'Salvar Alterações' }).click()
      await expect(page.getByText(/atualizada com sucesso/i)).toBeVisible()
    })

    test('aumentar o desconto acima do limite abre o modal e a liberação do master permite salvar', async ({
      page,
    }) => {
      await open_reservation_edit(page, RESERVA_ACIMA_LIMITE_ID)

      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()
      await expect(page.getByRole('dialog')).toContainText('10%')

      await release_with_master(page, 'Maria Gerente', VALID_MASTER_PASSWORD)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.getByRole('button', { name: 'Salvar Alterações' }).click()

      await expect(page.getByText(/atualizada com sucesso/i)).toBeVisible()
    })
  })
})
