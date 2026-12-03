import { expect, type Page, test } from '@playwright/test'
import { loginAsAdmin } from '../utils/login_as_admin'

test.describe('Hotéis (admin)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
  })

  test('lista os hotéis cadastrados', async ({ page }) => {
    await page.goto('/hoteis')

    await expect(page.getByRole('heading', { name: 'Hotéis' })).toBeVisible()
    await expect(
      page.getByRole('cell', { name: 'Grand Palace Hotel' })
    ).toBeVisible()
    await expect(
      page.getByRole('cell', { name: 'Hotel Mar Azul' })
    ).toBeVisible()
  })

  test('cria um hotel e volta para a listagem', async ({ page }) => {
    await page.goto('/hoteis')
    await page.getByRole('link', { name: 'Novo hotel' }).click()
    await expect(page).toHaveURL(/\/hoteis\/novo/)

    await page.getByLabel('Nome do Hotel').fill('Hotel Aurora')
    await page.getByLabel('Razão Social').fill('Aurora Ltda')
    await page.getByLabel('Nome Fantasia').fill('Aurora Hotel')
    await page.getByLabel('CNPJ').fill('11222333000144')
    await page.getByLabel('E-mail Comercial').fill('contato@aurora.com')
    await page.getByLabel('Telefone Comercial').fill('11988887777')
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('Hotel criado com sucesso.')).toBeVisible()
    await expect(page).toHaveURL(/\/hoteis$/)
  })

  test('mostra erros de validação ao salvar hotel vazio', async ({ page }) => {
    await page.goto('/hoteis/novo')

    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('CNPJ deve ter 14 dígitos')).toBeVisible()
    await expect(page.getByText('E-mail comercial inválido')).toBeVisible()
    await expect(page).toHaveURL(/\/hoteis\/novo/)
  })

  test('edita um hotel existente', async ({ page }) => {
    await page.goto('/hoteis')
    const linha = page.getByRole('row', { name: /Grand Palace Hotel/ })
    await linha.getByTitle('Editar').click()

    await expect(page.getByLabel('Nome Fantasia')).toHaveValue(
      'Grand Palace Hotel'
    )
    await page.getByLabel('Nome Fantasia').fill('Grand Palace Renovado')
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('Hotel atualizado.')).toBeVisible()
    await expect(page).toHaveURL(/\/hoteis$/)
  })

  test.describe('US3 - operador informa o CNPJ e os dados cadastrais são preenchidos', () => {
    // /admin/cnpjs/:cnpj is an MSW mock: 19131243000197 found, 11444777000161 503.
    const CNPJ_FOUND = '19131243000197'

    function track_cnpj_lookups(page: Page) {
      const paths: string[] = []
      page.on('request', request => {
        const { pathname } = new URL(request.url())
        if (/^\/admin\/cnpjs\//.test(pathname)) paths.push(pathname)
      })
      return paths
    }

    test('novo hotel: preenche pelo CNPJ e cria o hotel (CA11)', async ({
      page,
    }) => {
      const lookups = track_cnpj_lookups(page)
      await page.goto('/hoteis/novo')

      await page.getByLabel('Nome do Hotel').fill('Hotel Exemplo')
      await page.getByLabel('CNPJ').pressSequentially(CNPJ_FOUND)

      await expect(page.getByLabel('Razão Social')).toHaveValue(
        'HOTEL EXEMPLO PARTICIPACOES LTDA'
      )
      await expect(page.getByLabel('Nome Fantasia')).toHaveValue(
        'Hotel Exemplo'
      )
      await expect(page.getByLabel('E-mail Comercial')).toHaveValue(
        'contato@hotelexemplo.com.br'
      )
      await expect(page.getByLabel('Telefone Comercial')).toHaveValue(
        '1133334444'
      )
      await expect(page.getByLabel('CNPJ')).toHaveValue('19.131.243/0001-97')
      expect(lookups).toEqual([`/admin/cnpjs/${CNPJ_FOUND}`])

      const create_request = page.waitForRequest(
        request =>
          request.method() === 'POST' &&
          new URL(request.url()).pathname === '/admin/hoteis'
      )
      await page.getByRole('button', { name: 'Salvar' }).click()

      expect((await create_request).postDataJSON()).toMatchObject({
        cnpj: CNPJ_FOUND,
      })
      await expect(page.getByText('Hotel criado com sucesso.')).toBeVisible()
    })

    test('novo hotel: mostra o erro quando o serviço está indisponível (CA12)', async ({
      page,
    }) => {
      await page.goto('/hoteis/novo')

      await page.getByLabel('CNPJ').pressSequentially('11444777000161')

      await expect(
        page.getByText('Serviço de consulta de CNPJ indisponível no momento')
      ).toBeVisible()
      await expect(page.getByLabel('Razão Social')).toHaveValue('')
    })

    test('editar hotel: abre com o CNPJ salvo sem consultar (CA11)', async ({
      page,
    }) => {
      const lookups = track_cnpj_lookups(page)
      await page.goto('/hoteis')
      const linha = page.getByRole('row', { name: /Grand Palace Hotel/ })
      await linha.getByTitle('Editar').click()

      await expect(page.getByLabel('Nome Fantasia')).toHaveValue(
        'Grand Palace Hotel'
      )
      await expect(page.getByLabel('CNPJ')).toHaveValue('12.345.678/0001-00')
      expect(lookups).toHaveLength(0)
    })
  })
})
