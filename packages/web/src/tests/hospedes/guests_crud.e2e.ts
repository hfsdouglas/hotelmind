import { expect, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

// The MSW store resets on every full reload, so each test starts from the
// seeded guests (Maria Silva, João Souza, Carlos Pereira + another hotel's guest)
// and navigates client-side afterwards.

async function open_guests(page: Page) {
  await page.goto('/recepcao/hospedes')
  await expect(page.getByRole('heading', { name: /hóspedes/i })).toBeVisible()
  await expect(page.getByRole('row', { name: /Maria Silva/ })).toBeVisible()
}

async function search(page: Page, term: string) {
  // Scoped to the page content: the sidebar has its own "Buscar no menu" input.
  const input = page.getByRole('main').getByPlaceholder(/pesquisar/i)
  await input.fill(term)
  await input.press('Enter')
}

test.describe('Recepção - cadastro de hóspedes', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
  })

  test.describe('US1 - listar e buscar hóspedes', () => {
    test('busca a partir de outra página e volta para pagina=1', async ({
      page,
    }) => {
      // 3 seeded guests with limite 50: page 2 is out of range on purpose, the
      // search must bring the user back to page 1 with the matching guest.
      await page.goto('/recepcao/hospedes?pagina=2')
      await expect(
        page.getByRole('heading', { name: /hóspedes/i })
      ).toBeVisible()

      await search(page, 'joão')

      await expect(page).toHaveURL(/busca=jo/)
      await expect(page).toHaveURL(/pagina=1/)
      await expect(page.getByRole('row', { name: /João Souza/ })).toBeVisible()
      await expect(page.getByRole('row', { name: /Maria Silva/ })).toHaveCount(
        0
      )
    })

    test('não encontra hóspede de outro hotel pela busca', async ({ page }) => {
      await open_guests(page)
      await expect(page.getByText('Hóspede Outro Hotel')).toHaveCount(0)

      await search(page, 'Outro Hotel')

      await expect(page.getByText(/nenhum hóspede cadastrado/i)).toBeVisible()
    })
  })

  test.describe('US2/US3/US4 - criar, buscar, editar e excluir', () => {
    test('percorre o ciclo completo de um hóspede', async ({ page }) => {
      await open_guests(page)

      await page.getByRole('link', { name: /novo hóspede/i }).click()
      await expect(page).toHaveURL(/\/recepcao\/hospedes\/novo$/)
      await page.getByLabel(/^nome completo/i).fill('Paula Lima')
      await page.getByLabel(/^e-mail/i).fill('paula@example.com')
      await page.getByLabel(/^cidade/i).fill('Curitiba')
      await page.getByLabel(/^uf/i).fill('PR')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/hóspede cadastrado/i)).toBeVisible()
      await expect(page).toHaveURL(/\/recepcao\/hospedes(\?.*)?$/)

      await search(page, 'paula')
      const row = page.getByRole('row', { name: /Paula Lima/ })
      await expect(row).toBeVisible()

      await row.getByRole('link', { name: /editar paula lima/i }).click()
      await expect(page).toHaveURL(/\/recepcao\/hospedes\/.+\/editar$/)
      await expect(page.getByLabel(/^cidade/i)).toHaveValue('Curitiba')
      await page.getByLabel(/^nome completo/i).fill('Paula Lima Rocha')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/hóspede atualizado/i)).toBeVisible()
      await search(page, 'paula')
      const edited = page.getByRole('row', { name: /Paula Lima Rocha/ })
      await expect(edited).toBeVisible()

      await edited
        .getByRole('button', { name: /excluir paula lima rocha/i })
        .click()
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: /^excluir$/i })
        .click()

      await expect(page.getByText(/hóspede excluído/i)).toBeVisible()
      await expect(
        page.getByRole('row', { name: /Paula Lima Rocha/ })
      ).toHaveCount(0)
    })

    test('não exclui hóspede vinculado a reservas', async ({ page }) => {
      await open_guests(page)

      await page
        .getByRole('row', { name: /Carlos Pereira/ })
        .getByRole('button', { name: /excluir carlos pereira/i })
        .click()
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: /^excluir$/i })
        .click()

      await expect(
        page.getByText(
          'Hóspede vinculado a 2 reserva(s); não pode ser excluído.'
        )
      ).toBeVisible()
      await expect(
        page.getByRole('row', { name: /Carlos Pereira/ })
      ).toBeVisible()
    })
  })

  test.describe('US2/US3 - máscaras de telefone e CEP', () => {
    test('formata telefone e CEP ao digitar e mostra formatado na edição', async ({
      page,
    }) => {
      await page.goto('/recepcao/hospedes/novo')

      await page.getByLabel(/^nome completo/i).fill('Rita Mascarada')
      const phone = page.getByLabel(/^telefone/i)
      const cep = page.getByLabel(/^cep/i)
      await phone.pressSequentially('37999990000')
      await cep.pressSequentially('35500000')
      await expect(phone).toHaveValue('(37) 99999-0000')
      await expect(cep).toHaveValue('35500-000')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/hóspede cadastrado/i)).toBeVisible()
      await search(page, 'rita')
      await page
        .getByRole('row', { name: /Rita Mascarada/ })
        .getByRole('link', { name: /editar rita mascarada/i })
        .click()

      await expect(page.getByLabel(/^telefone/i)).toHaveValue('(37) 99999-0000')
      await expect(page.getByLabel(/^cep/i)).toHaveValue('35500-000')
    })

    test('mantém telefone internacional e código postal estrangeiro como digitados', async ({
      page,
    }) => {
      await page.goto('/recepcao/hospedes/novo')

      await page.getByLabel(/^nome completo/i).fill('John Smith')
      await page.getByLabel(/^telefone/i).pressSequentially('+1 415 555 0100')
      const country = page.getByLabel(/^país/i)
      await country.fill('Portugal')
      await page.getByRole('checkbox', { name: 'Estrangeiro' }).click()
      await page.getByLabel(/^cep/i).pressSequentially('1000-001')
      await expect(page.getByLabel(/^telefone/i)).toHaveValue('+1 415 555 0100')
      await expect(page.getByLabel(/^cep/i)).toHaveValue('1000-001')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/hóspede cadastrado/i)).toBeVisible()
      await search(page, 'john')
      await page
        .getByRole('row', { name: /John Smith/ })
        .getByRole('link', { name: /editar john smith/i })
        .click()

      await expect(page.getByLabel(/^telefone/i)).toHaveValue('+14155550100')
      await expect(page.getByLabel(/^cep/i)).toHaveValue('1000-001')
      await expect(
        page.getByRole('checkbox', { name: 'Estrangeiro' })
      ).toBeChecked()
    })
  })

  test.describe('US2 - documento duplicado', () => {
    test('mostra o 409 da API ao cadastrar CPF já existente', async ({
      page,
    }) => {
      await page.goto('/recepcao/hospedes/novo')

      await page.getByLabel(/^nome completo/i).fill('Outra Maria')
      await page.getByRole('combobox', { name: /tipo de documento/i }).click()
      await page.getByRole('option', { name: /^cpf$/i }).click()
      await page.getByLabel(/número do documento/i).fill('529.982.247-25')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(
        page.getByText('Já existe hóspede com este documento.')
      ).toBeVisible()
      await expect(page).toHaveURL(/\/recepcao\/hospedes\/novo$/)
    })
  })
})
