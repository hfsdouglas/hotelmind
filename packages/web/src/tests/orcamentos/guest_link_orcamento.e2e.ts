import { expect, type Page, test } from '@playwright/test'
import {
  ORCAMENTO_COM_HOSPEDE_ID,
  orcamento_pendente_fixture,
} from '../../mocks/orcamentos/orcamentos_handlers'
import { open_new_quote_until_grid } from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

async function search_and_select(page: Page, term: string) {
  await page.getByRole('button', { name: 'Buscar hóspede cadastrado' }).click()
  const dialog = page.getByRole('dialog', { name: /buscar hóspede/i })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel(/nome, telefone, cpf ou e-mail/i).fill(term)
  await dialog
    .getByRole('button', { name: /selecionar/i })
    .first()
    .click()
  await expect(dialog).toBeHidden()
}

function wait_quote_request(page: Page, method: 'POST' | 'PUT') {
  return page.waitForRequest(
    request =>
      request.method() === method &&
      new URL(request.url()).pathname.startsWith('/orcamentos') &&
      !new URL(request.url()).pathname.endsWith('/converter')
  )
}

test.describe('Orçamento - vínculo com hóspede cadastrado (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page, 'master@example.com')
  })

  test.describe('HU03: vincular o hóspede ao orçamento e manter o vínculo', () => {
    test('a lupa do novo orçamento abre o modal "Buscar hóspede" (CA01)', async ({
      page,
    }) => {
      await page.goto('/reservas/orcamentos/novo')

      await page
        .getByRole('button', { name: 'Buscar hóspede cadastrado' })
        .click()

      await expect(
        page.getByRole('dialog', { name: /buscar hóspede/i })
      ).toBeVisible()
    })

    test('vincula pelo modal, salva com hospede_id e reabre com o indicador (CA03, CA09)', async ({
      page,
    }) => {
      await open_new_quote_until_grid(page)
      await search_and_select(page, 'maria')
      await expect(
        page.getByText(/cadastro vinculado: maria silva/i)
      ).toBeVisible()

      const post = wait_quote_request(page, 'POST')
      await page.getByRole('button', { name: 'Salvar' }).click()

      const body = (await post).postDataJSON()
      expect(body).toMatchObject({
        hospede_id: 'guest-1',
        lead: { nome: 'Maria Silva', email: 'maria@example.com' },
      })
      await expect(page).toHaveURL(
        new RegExp(
          `/reservas/orcamentos/${orcamento_pendente_fixture.id}/editar$`
        )
      )
      await expect(
        page.getByText(/cadastro vinculado: maria silva/i)
      ).toBeVisible()
    })

    test('abrir o editar orçamento vinculado mostra o indicador sem consultar o lookup (CA06)', async ({
      page,
    }) => {
      const lookups: string[] = []
      page.on('request', request => {
        if (new URL(request.url()).pathname === '/guests/lookup') {
          lookups.push(request.url())
        }
      })

      await page.goto(`/reservas/orcamentos/${ORCAMENTO_COM_HOSPEDE_ID}/editar`)

      await expect(
        page.getByText(/cadastro vinculado: maria silva/i)
      ).toBeVisible()
      await expect(page.getByLabel('Nome Completo *')).toHaveValue(
        'Maria Silva'
      )
      expect(lookups).toEqual([])
    })

    test('desvincular no editar envia hospede_id null e remove o indicador (CA03, CA09)', async ({
      page,
    }) => {
      await page.goto(`/reservas/orcamentos/${ORCAMENTO_COM_HOSPEDE_ID}/editar`)
      await expect(
        page.getByText(/cadastro vinculado: maria silva/i)
      ).toBeVisible()

      await page.getByRole('button', { name: /desvincular/i }).click()
      const put = wait_quote_request(page, 'PUT')
      await page.getByRole('button', { name: 'Salvar' }).click()

      const body = (await put).postDataJSON()
      expect(body).toHaveProperty('hospede_id', null)
      await expect(
        page.getByText('Orçamento atualizado com sucesso!')
      ).toBeVisible()
      await expect(page.getByText(/cadastro vinculado/i)).toHaveCount(0)
    })
  })
})
