import { expect, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

// Runs with VITE_E2E_MOCKS=true: /cnpjs/:cnpj is an MSW mock
// (19131243000197 found, 11222333000181 404, 11444777000161 503).
// No request ever reaches BrasilAPI or a real API.

const CNPJ_FOUND = '19131243000197'
const CNPJ_NOT_FOUND = '11222333000181'
const CNPJ_UNAVAILABLE = '11444777000161'

/** Collects the pathname of every request matching `pattern`. */
function track_requests(page: Page, pattern: RegExp) {
  const paths: string[] = []
  page.on('request', request => {
    const { pathname } = new URL(request.url())
    if (pattern.test(pathname)) paths.push(pathname)
  })
  return paths
}

test.describe('Consulta de CNPJ nos cadastros', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
  })

  test.describe('US1 - funcionário informa o CNPJ do hotel nas configurações', () => {
    test('preenche os dados cadastrais e salva o CNPJ em dígitos (CA09)', async ({
      page,
    }) => {
      const lookups = track_requests(page, /^\/cnpjs\//)
      await page.goto('/configuracoes/hotel')
      const cnpj = page.getByLabel(/^cnpj/i)
      await expect(cnpj).toBeVisible()
      expect(lookups).toHaveLength(0)

      await cnpj.clear()
      await cnpj.pressSequentially(CNPJ_FOUND)

      await expect(page.getByLabel(/^razão social/i)).toHaveValue(
        'HOTEL EXEMPLO PARTICIPACOES LTDA'
      )
      await expect(page.getByLabel(/^nome fantasia/i)).toHaveValue(
        'Hotel Exemplo'
      )
      await expect(page.getByLabel(/^e-mail comercial/i)).toHaveValue(
        'contato@hotelexemplo.com.br'
      )
      await expect(page.getByLabel(/^telefone comercial/i)).toHaveValue(
        '1133334444'
      )
      await expect(cnpj).toHaveValue('19.131.243/0001-97')
      expect(lookups).toEqual([`/cnpjs/${CNPJ_FOUND}`])

      const save_request = page.waitForRequest(
        request =>
          request.method() === 'PUT' &&
          new URL(request.url()).pathname === '/hoteis/configuracao'
      )
      await page.getByRole('button', { name: /^salvar$/i }).click()

      expect((await save_request).postDataJSON()).toMatchObject({
        cnpj: CNPJ_FOUND,
        razao_social: 'HOTEL EXEMPLO PARTICIPACOES LTDA',
        email_comercial: 'contato@hotelexemplo.com.br',
      })
    })

    test('mostra o erro quando o serviço está indisponível e mantém os campos (CA12)', async ({
      page,
    }) => {
      await page.goto('/configuracoes/hotel')
      const nome_fantasia = page.getByLabel(/^nome fantasia/i)
      await expect(nome_fantasia).toHaveValue('Pousada Mar Azul')

      await page.getByLabel(/^cnpj/i).pressSequentially(CNPJ_UNAVAILABLE)

      await expect(
        page.getByText('Serviço de consulta de CNPJ indisponível no momento')
      ).toBeVisible()
      await expect(nome_fantasia).toHaveValue('Pousada Mar Azul')
      await expect(page.getByLabel(/^cnpj/i)).toBeEditable()
    })
  })

  test.describe('US2 - funcionário informa o CNPJ de um parceiro PJ', () => {
    test('preenche dados cadastrais e endereço sem consultar o CEP (CA10)', async ({
      page,
    }) => {
      const cep_lookups = track_requests(page, /^\/ceps\//)
      await page.goto('/comercial/parceiros/novo')

      await page.getByLabel(/^cnpj/i).pressSequentially(CNPJ_FOUND)

      await expect(page.getByLabel(/^razão social/i)).toHaveValue(
        'HOTEL EXEMPLO PARTICIPACOES LTDA'
      )
      await expect(page.getByLabel(/^nome fantasia/i)).toHaveValue(
        'Hotel Exemplo'
      )
      await expect(page.getByLabel(/^cep/i)).toHaveValue('01310-930')
      await expect(page.getByLabel(/^logradouro/i)).toHaveValue(
        'AVENIDA PAULISTA'
      )
      await expect(page.getByLabel(/^número$/i)).toHaveValue('1578')
      await expect(page.getByLabel(/^bairro/i)).toHaveValue('BELA VISTA')
      await expect(page.getByLabel(/^cidade/i)).toHaveValue('SAO PAULO')
      await expect(page.getByLabel(/^estado/i)).toHaveValue('SP')
      await expect(page.getByLabel(/^país/i)).toHaveValue('Brasil')
      await expect(page.getByLabel(/^cnpj/i)).toHaveValue('19.131.243/0001-97')
      expect(cep_lookups).toHaveLength(0)
    })

    test('avisa quando o CNPJ não é encontrado (CA12)', async ({ page }) => {
      await page.goto('/comercial/parceiros/novo')

      await page.getByLabel(/^cnpj/i).pressSequentially(CNPJ_NOT_FOUND)

      await expect(
        page.getByText('CNPJ não encontrado. Preencha os dados manualmente.')
      ).toBeVisible()
      await expect(page.getByLabel(/^razão social/i)).toHaveValue('')
    })

    test('não consulta CNPJ para parceiro estrangeiro (CA10)', async ({
      page,
    }) => {
      const lookups = track_requests(page, /^\/cnpjs\//)
      await page.goto('/comercial/parceiros/novo')

      await page
        .getByRole('checkbox', { name: /parceiro estrangeiro/i })
        .click()
      await page.getByLabel(/tax id/i).pressSequentially(CNPJ_FOUND)

      await expect(page.getByLabel(/tax id/i)).toHaveValue(CNPJ_FOUND)
      await expect(page.getByLabel(/^razão social/i)).toHaveValue('')
      expect(lookups).toHaveLength(0)
    })
  })
})
