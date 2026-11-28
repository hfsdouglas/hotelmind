import { expect, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

// Runs with VITE_E2E_MOCKS=true: /ceps/:cep and the public CEP route are MSW
// mocks (01310930 found, 20040002 found by the system fallback, 00000000 503).
// No request ever reaches BrasilAPI or a real API.

const UNAVAILABLE_TOAST =
  'Serviço de consulta de endereços indisponível no momento'

/** Collects every CEP lookup request made by the page. */
function track_cep_requests(page: Page) {
  const urls: string[] = []
  page.on('request', request => {
    if (/\/ceps\/[\d-]+$/.test(new URL(request.url()).pathname)) {
      urls.push(request.url())
    }
  })
  return urls
}

/** Current values of every input (public FNRH inputs have no labels). */
function input_values(page: Page) {
  return page
    .locator('input')
    .evaluateAll(inputs =>
      inputs.map(input => (input as HTMLInputElement).value)
    )
}

async function search_guest(page: Page, term: string) {
  const input = page.getByRole('main').getByPlaceholder(/pesquisar/i)
  await input.fill(term)
  await input.press('Enter')
}

async function open_guest_edit(page: Page, name: string) {
  await search_guest(page, name.split(' ')[0].toLowerCase())
  await page
    .getByRole('row', { name: new RegExp(name) })
    .getByRole('link', { name: new RegExp(`editar ${name}`, 'i') })
    .click()
  await expect(page).toHaveURL(/\/recepcao\/hospedes\/.+\/editar$/)
}

test.describe('Consulta de CEP nos endereços', () => {
  test.describe('US1 - recepcionista digita o CEP e o endereço é preenchido', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page)
    })

    test('hóspede: preenche pelo CEP, salva e reabre sem nova consulta', async ({
      page,
    }) => {
      const requests = track_cep_requests(page)
      await page.goto('/recepcao/hospedes/novo')

      await page.getByLabel(/^nome completo/i).fill('Carla Paulista')
      await page.getByLabel(/^cep/i).pressSequentially('01310930')

      await expect(page.getByLabel(/^logradouro/i)).toHaveValue(
        'Avenida Paulista'
      )
      await expect(page.getByLabel(/^bairro/i)).toHaveValue('Bela Vista')
      await expect(page.getByLabel(/^cidade/i)).toHaveValue('São Paulo')
      await expect(page.getByLabel(/^uf/i)).toHaveValue('SP')
      await expect(page.getByLabel(/^país/i)).toHaveValue('Brasil')
      await expect(page.getByLabel(/^cep/i)).toHaveValue('01310-930')
      await page.getByLabel(/^número$/i).fill('1578')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/hóspede cadastrado/i)).toBeVisible()
      expect(requests).toHaveLength(1)

      await open_guest_edit(page, 'Carla Paulista')
      await expect(page.getByLabel(/^cep/i)).toHaveValue('01310-930')
      await expect(page.getByLabel(/^logradouro/i)).toHaveValue(
        'Avenida Paulista'
      )
      await expect(
        page.getByRole('checkbox', { name: 'Estrangeiro', exact: true })
      ).not.toBeChecked()
      expect(requests).toHaveLength(1)
    })

    test('hóspede: resposta do fallback do sistema preenche sem toast', async ({
      page,
    }) => {
      await page.goto('/recepcao/hospedes/novo')

      await page.getByLabel(/^cep/i).pressSequentially('20040002')

      await expect(page.getByLabel(/^logradouro/i)).toHaveValue(
        'Avenida Rio Branco'
      )
      await expect(page.getByLabel(/^cidade/i)).toHaveValue('Rio de Janeiro')
      await expect(page.getByText(UNAVAILABLE_TOAST)).toHaveCount(0)
    })

    test('parceiro: preenche pelo CEP e o "Estrangeiro" do parceiro é copiado para o endereço', async ({
      page,
    }) => {
      await page.goto('/comercial/parceiros/novo')

      await page.getByLabel(/^cep/i).pressSequentially('01310930')
      await expect(page.getByLabel(/^logradouro/i)).toHaveValue(
        'Avenida Paulista'
      )
      await expect(page.getByLabel(/^cidade/i)).toHaveValue('São Paulo')
      await expect(page.getByLabel(/^estado/i)).toHaveValue('SP')

      const address_flag = page.getByRole('checkbox', {
        name: 'Estrangeiro',
        exact: true,
      })
      await expect(address_flag).not.toBeChecked()
      await page
        .getByRole('checkbox', { name: /parceiro estrangeiro/i })
        .click()
      await expect(address_flag).toBeChecked()
    })
  })

  test.describe('US2 - hóspede na FNRH pública preenche pelo CEP', () => {
    test('consulta pela rota com token e salva a ficha', async ({ page }) => {
      const requests = track_cep_requests(page)
      await page.goto('/fnrh/fnrh-valido')
      await expect(
        page.getByRole('heading', { name: 'Hotel Fazenda Paraíso' })
      ).toBeVisible()

      await page
        .getByRole('textbox', { name: /^CEP/ })
        .pressSequentially('01310930')

      await expect.poll(() => input_values(page)).toContain('Avenida Paulista')
      await expect.poll(() => input_values(page)).toContain('Bela Vista')
      expect(requests).toHaveLength(1)
      expect(requests[0]).toContain(
        '/reservas/publico/fnrh-valido/ceps/01310930'
      )

      await page.getByRole('button', { name: /salvar ficha/i }).click()
      await expect(page.getByText(/ficha do hóspede 1 salva/i)).toBeVisible()
    })
  })

  test.describe('US3 - endereço estrangeiro sem máscara e sem consulta', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page)
    })

    test('hóspede: marca "Estrangeiro", digita código livre e reabre marcado', async ({
      page,
    }) => {
      const requests = track_cep_requests(page)
      await page.goto('/recepcao/hospedes/novo')

      await page.getByLabel(/^nome completo/i).fill('Oliver Twist')
      await page
        .getByRole('checkbox', { name: 'Estrangeiro', exact: true })
        .click()
      await page.getByLabel(/^cep/i).pressSequentially('SW1A 1AA')
      await expect(page.getByLabel(/^cep/i)).toHaveValue('SW1A 1AA')
      await page.getByLabel(/^país/i).fill('Reino Unido')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/hóspede cadastrado/i)).toBeVisible()
      await open_guest_edit(page, 'Oliver Twist')
      await expect(
        page.getByRole('checkbox', { name: 'Estrangeiro', exact: true })
      ).toBeChecked()
      await expect(page.getByLabel(/^cep/i)).toHaveValue('SW1A 1AA')
      expect(requests).toHaveLength(0)
    })
  })

  test.describe('US4 - serviço fora do ar não bloqueia o cadastro', () => {
    test.beforeEach(async ({ page }) => {
      await login_as_staff(page)
    })

    test('hóspede: mostra o toast e salva o endereço digitado à mão', async ({
      page,
    }) => {
      await page.goto('/recepcao/hospedes/novo')

      await page.getByLabel(/^nome completo/i).fill('Bruno Manual')
      await page.getByLabel(/^cep/i).pressSequentially('00000000')
      await expect(page.getByText(UNAVAILABLE_TOAST)).toBeVisible()

      await page.getByLabel(/^logradouro/i).fill('Rua Digitada')
      await page.getByLabel(/^cidade/i).fill('Oliveira')
      await page.getByLabel(/^uf/i).fill('MG')
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/hóspede cadastrado/i)).toBeVisible()
      await open_guest_edit(page, 'Bruno Manual')
      await expect(page.getByLabel(/^logradouro/i)).toHaveValue('Rua Digitada')
      await expect(page.getByLabel(/^cep/i)).toHaveValue('00000-000')
    })
  })
})
