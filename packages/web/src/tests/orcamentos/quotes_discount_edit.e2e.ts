import { expect, test } from '@playwright/test'
import { VALID_MASTER_PASSWORD } from '../../mocks/auth/discount_authorization_handlers'
import {
  ORCAMENTO_ACIMA_LIMITE_ID,
  ORCAMENTO_DESCONTO_GERAL_ID,
  ORCAMENTO_DESCONTOS_ID,
} from '../../mocks/orcamentos/orcamentos_handlers'
import { discount_fields, release_with_master } from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

async function open_quote_edit(
  page: import('@playwright/test').Page,
  id: string
) {
  await page.goto(`/reservas/orcamentos/${id}/editar`)
  await expect(page.getByRole('table')).toBeVisible()
}

test.describe('Editar orçamento - grid de diárias e descontos (web)', () => {
  test.describe('história: ver os descontos salvos do orçamento', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'master@example.com')
    })

    test('mostra o grid preenchido com bruto, desconto e líquido salvos e o cupom', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_DESCONTOS_ID)

      await expect(page.getByRole('heading', { name: 'Diárias' })).toBeVisible()
      await expect(page.getByRole('row')).toHaveCount(4) // header + 3 nights
      await expect(discount_fields(page).nth(1)).toHaveValue('10')
      await expect(page.getByRole('row').nth(2)).toContainText('R$ 300,00')
      await expect(page.getByRole('row').nth(2)).toContainText('R$ 270,00')
      await expect(page.getByLabel('Cupom de desconto')).toHaveValue('VERAO10')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 870,00')
    })

    test('mostra o desconto geral em R$ salvo', async ({ page }) => {
      await open_quote_edit(page, ORCAMENTO_DESCONTO_GERAL_ID)

      await expect(
        page.getByLabel('Desconto geral', { exact: true })
      ).toHaveValue('100')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 800,00')
    })
  })

  test.describe('história: renegociar o desconto de um orçamento salvo', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'master@example.com')
    })

    test('altera o desconto de uma diária, salva e vê o novo líquido', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_DESCONTOS_ID)

      await discount_fields(page).nth(1).fill('5')
      await expect(page.getByRole('row').nth(2)).toContainText('R$ 285,00')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toBeVisible()
      await expect(discount_fields(page).nth(1)).toHaveValue('5')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 885,00')
    })

    test('altera o desconto geral para 8%, salva e o grid reflete o percentual', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_DESCONTOS_ID)

      await page.getByLabel('Desconto geral', { exact: true }).fill('8')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toBeVisible()
      for (const field of await discount_fields(page).all()) {
        await expect(field).toHaveValue('8')
      }
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 828,00')
    })

    test('zera todos os descontos, salva e o orçamento volta ao valor bruto', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_DESCONTOS_ID)

      await discount_fields(page).nth(1).fill('0')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toBeVisible()
      await expect(discount_fields(page).nth(1)).toHaveValue('0')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 900,00')
    })

    test('salvar só com outra alteração mantém os descontos salvos', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_DESCONTOS_ID)

      await page.getByLabel('Nome Completo *').fill('Patrícia Gomes Lima')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toBeVisible()
      await expect(discount_fields(page).nth(1)).toHaveValue('10')
      await expect(page.getByText(/Total líquido/)).toContainText('R$ 870,00')
    })

    test('desconto geral em R$ maior que o bruto mostra erro e bloqueia o envio', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_DESCONTOS_ID)

      await page
        .getByLabel('Tipo do desconto geral')
        .getByRole('button', { name: 'R$', exact: true })
        .click()
      await page.getByLabel('Desconto geral', { exact: true }).fill('900.01')
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(
        page.getByText('O desconto excede o valor bruto total.')
      ).toBeVisible()
      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toHaveCount(0)
    })
  })

  test.describe('história: usuário com limite de desconto', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page, 'limitado@example.com')
    })

    test('desconto salvo acima do limite não abre o modal e salva sem autorização', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_ACIMA_LIMITE_ID)

      await discount_fields(page).nth(1).click()
      await page.getByLabel('Nome Completo *').click()
      await expect(page.getByRole('dialog')).toHaveCount(0)

      await page.getByRole('button', { name: 'Salvar' }).click()
      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toBeVisible()
      await expect(discount_fields(page).nth(1)).toHaveValue('15')
    })

    test('aumentar o desconto acima do limite abre o modal e a liberação do master permite salvar', async ({
      page,
    }) => {
      await open_quote_edit(page, ORCAMENTO_ACIMA_LIMITE_ID)

      await discount_fields(page).first().fill('25')
      await page.getByLabel('Nome Completo *').click()
      await expect(page.getByRole('dialog')).toContainText('10%')

      await release_with_master(page, 'Maria Gerente', VALID_MASTER_PASSWORD)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.getByRole('button', { name: 'Salvar' }).click()

      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toBeVisible()
    })
  })
})
