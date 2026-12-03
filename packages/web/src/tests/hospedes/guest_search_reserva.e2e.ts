import { expect, type Page, test } from '@playwright/test'
import {
  LOOKUP_AMBIGUOUS_PHONE,
  LOOKUP_OTHER_HOTEL_PHONE,
  LOOKUP_SINGLE_EMAIL,
  LOOKUP_SINGLE_PHONE,
} from '../../mocks/guests/guests_handlers'
import { open_new_reservation_until_grid } from '../utils/discount_flow'
import { login_as_staff } from '../utils/login_as_staff'

const AMBIGUOUS_TOAST =
  'Mais de um hóspede com este contato. Use a busca para escolher.'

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

function wait_reservation_post(page: Page) {
  return page.waitForRequest(
    request =>
      request.method() === 'POST' &&
      new URL(request.url()).pathname === '/reservas'
  )
}

test.describe('Nova reserva - busca e vínculo de hóspede (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page, 'master@example.com')
  })

  test.describe('HU01: buscar hóspede pela lupa e preencher o titular', () => {
    test('a lupa ao lado do nome abre o modal "Buscar hóspede" (CA01)', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')

      await page
        .getByRole('button', { name: 'Buscar hóspede cadastrado' })
        .click()

      await expect(
        page.getByRole('dialog', { name: /buscar hóspede/i })
      ).toBeVisible()
    })

    test('encontra pelo CPF formatado e preenche nome, celular e e-mail (CA02, CA03)', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')

      await search_and_select(page, '529.982.247-25')

      await expect(page.getByLabel('Nome Completo *')).toHaveValue(
        'Maria Silva'
      )
      await expect(page.getByLabel('Celular / WhatsApp *')).toHaveValue(
        '(11) 99999-0001'
      )
      await expect(page.getByLabel('E-mail')).toHaveValue('maria@example.com')
      await expect(
        page.getByText(/cadastro vinculado: maria silva/i)
      ).toBeVisible()
    })

    test('mostra "Nenhum hóspede encontrado" para um termo sem resultado e nunca lista hóspede de outro hotel (CA02, CA08)', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')
      await page
        .getByRole('button', { name: 'Buscar hóspede cadastrado' })
        .click()
      const dialog = page.getByRole('dialog', { name: /buscar hóspede/i })

      await dialog
        .getByLabel(/nome, telefone, cpf ou e-mail/i)
        .fill('Outro Hotel')

      await expect(dialog.getByText('Nenhum hóspede encontrado')).toBeVisible()
      await expect(dialog.getByText('Hóspede Outro Hotel')).toHaveCount(0)
    })
  })

  test.describe('HU02: preencher em segundo plano pelo celular ou e-mail', () => {
    test('celular de 11 dígitos de um único hóspede preenche e vincula (CA04)', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')

      await page
        .getByLabel('Celular / WhatsApp *')
        .pressSequentially(LOOKUP_SINGLE_PHONE)

      await expect(
        page.getByText(/cadastro vinculado: maria silva/i)
      ).toBeVisible()
      await expect(page.getByLabel('Nome Completo *')).toHaveValue(
        'Maria Silva'
      )
      await expect(page.getByLabel('E-mail')).toHaveValue('maria@example.com')
    })

    test('e-mail válido de um único hóspede preenche e vincula (CA04)', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')

      await page.getByLabel('E-mail').pressSequentially(LOOKUP_SINGLE_EMAIL)

      await expect(
        page.getByText(/cadastro vinculado: maria silva/i)
      ).toBeVisible()
      await expect(page.getByLabel('Celular / WhatsApp *')).toHaveValue(
        '(11) 99999-0001'
      )
    })

    test('celular de 2+ hóspedes mostra o aviso e não preenche (CA05)', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')

      await page
        .getByLabel('Celular / WhatsApp *')
        .pressSequentially(LOOKUP_AMBIGUOUS_PHONE)

      await expect(page.getByText(AMBIGUOUS_TOAST)).toBeVisible()
      await expect(page.getByLabel('Nome Completo *')).toHaveValue('')
      await expect(page.getByText(/cadastro vinculado/i)).toHaveCount(0)
    })

    test('celular cadastrado só em outro hotel não preenche nada (CA05, CA08)', async ({
      page,
    }) => {
      await page.goto('/reservas/nova')
      await page.getByLabel('Nome Completo *').fill('Digitado à mão')

      await page
        .getByLabel('Celular / WhatsApp *')
        .pressSequentially(LOOKUP_OTHER_HOTEL_PHONE)

      await expect(
        page.getByRole('status', { name: 'Buscando hóspede' })
      ).toHaveCount(0)
      await expect(page.getByLabel('Nome Completo *')).toHaveValue(
        'Digitado à mão'
      )
      await expect(page.getByText(/cadastro vinculado/i)).toHaveCount(0)
    })
  })

  test.describe('HU04: reserva criada com hóspede selecionado vincula o hóspede principal', () => {
    test('envia hospede_id do hóspede selecionado ao salvar (CA11)', async ({
      page,
    }) => {
      await open_new_reservation_until_grid(page)
      await search_and_select(page, 'maria')

      const post = wait_reservation_post(page)
      await page.getByRole('button', { name: 'Salvar' }).click()

      const body = (await post).postDataJSON()
      expect(body).toMatchObject({
        titular_nome: 'Maria Silva',
        hospede_id: 'guest-1',
      })
    })

    test('após "Desvincular" salva sem hospede_id (CA03)', async ({ page }) => {
      await open_new_reservation_until_grid(page)
      await search_and_select(page, 'maria')
      await page.getByRole('button', { name: /desvincular/i }).click()
      await expect(page.getByText(/cadastro vinculado/i)).toHaveCount(0)

      const post = wait_reservation_post(page)
      await page.getByRole('button', { name: 'Salvar' }).click()

      const body = (await post).postDataJSON()
      expect(body.titular_nome).toBe('Maria Silva')
      expect(body.hospede_id ?? null).toBeNull()
    })
  })
})
