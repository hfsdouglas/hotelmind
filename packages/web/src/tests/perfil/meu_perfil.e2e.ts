import { expect, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

// 1x1 transparent PNG
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
)

async function open_meu_perfil(page: Page) {
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('link', { name: 'Editar meu perfil' }).click()
  await expect(page.getByRole('heading', { name: 'Meu perfil' })).toBeVisible()
}

test.describe('Meu perfil - foto', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
    await open_meu_perfil(page)
  })

  test('envia uma foto PNG, salva e mostra no avatar do menu lateral', async ({
    page,
  }) => {
    await page.locator('input[type="file"]').setInputFiles({
      name: 'foto.png',
      mimeType: 'image/png',
      buffer: PNG_1X1,
    })
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('Perfil atualizado com sucesso.')).toBeVisible()
    await page.getByRole('button', { name: 'Menu' }).click()
    const link = page.getByRole('link', { name: 'Editar meu perfil' })
    await expect(link.locator('img')).toHaveAttribute('src', /^data:image\/png/)
  })

  test('recusa foto acima de 1 MB e nao envia nenhuma requisicao', async ({
    page,
  }) => {
    const puts: string[] = []
    page.on('request', request => {
      if (request.method() === 'PUT' && request.url().includes('/perfil')) {
        puts.push(request.url())
      }
    })

    await page.locator('input[type="file"]').setInputFiles({
      name: 'grande.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(1_048_577),
    })

    await expect(
      page.getByText('A foto deve ter no máximo 1 MB.')
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Salvar' })).toBeDisabled()
    expect(puts).toHaveLength(0)
  })
})

test.describe('Meu perfil - senha', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
    await open_meu_perfil(page)
  })

  test('senha atual incorreta mostra o erro no campo e mantem a sessao', async ({
    page,
  }) => {
    await page.getByLabel('Senha atual').fill('senha-errada')
    await page.getByLabel('Nova senha', { exact: true }).fill('NovaSenha123')
    await page.getByLabel('Confirmar nova senha').fill('NovaSenha123')
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('Senha atual incorreta.')).toBeVisible()
    await expect(page).toHaveURL(/\/perfil$/)
    await expect(
      page.getByRole('heading', { name: 'Meu perfil' })
    ).toBeVisible()
  })

  test('troca de senha valida mostra o aviso e limpa os campos', async ({
    page,
  }) => {
    await page.getByLabel('Senha atual').fill('senha1234')
    await page.getByLabel('Nova senha', { exact: true }).fill('NovaSenha123')
    await page.getByLabel('Confirmar nova senha').fill('NovaSenha123')
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('Perfil atualizado com sucesso.')).toBeVisible()
    await expect(page.getByLabel('Senha atual')).toHaveValue('')
    await expect(page.getByLabel('Nova senha', { exact: true })).toHaveValue('')
    await expect(page.getByLabel('Confirmar nova senha')).toHaveValue('')
  })
})
