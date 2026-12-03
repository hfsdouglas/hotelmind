import { expect, test } from '@playwright/test'

test.describe('FNRH pública (web)', () => {
  test('exibe o resumo da hospedagem e as fichas dos hóspedes', async ({
    page,
  }) => {
    await page.goto('/fnrh/fnrh-valido')

    await expect(
      page.getByRole('heading', { name: 'Hotel Fazenda Paraíso' })
    ).toBeVisible()
    await expect(page.getByText('Dados da Hospedagem')).toBeVisible()
    await expect(page.getByText('Renata Vasconcellos').first()).toBeVisible()
    await expect(page.getByText('20/12/2026 a 22/12/2026')).toBeVisible()
    await expect(page.getByText('1/2 preenchida(s)')).toBeVisible()
  })

  test('mostra ficha indisponível para token inválido', async ({ page }) => {
    await page.goto('/fnrh/token-inexistente')

    await expect(
      page.getByRole('heading', { name: 'Ficha não disponível' })
    ).toBeVisible({ timeout: 20_000 }) // react-query retries failed requests first
  })

  test('preenche uma posição vazia (id null) e salva sem enviar concluir (Rev. 1/Rev. 2, CA19, CA28)', async ({
    page,
  }) => {
    await page.goto('/fnrh/fnrh-valido')
    await expect(page.getByText('1/2 preenchida(s)')).toBeVisible()

    await page.getByRole('button', { name: /Hóspede 2/ }).click()
    await page
      .getByPlaceholder('Nome igual ao documento oficial')
      .fill('Bruno Vasconcellos')
    const put = page.waitForRequest(
      request =>
        request.method() === 'PUT' &&
        new URL(request.url()).pathname ===
          '/reservas/publico/fnrh-valido/hospedes/2'
    )
    await page.getByRole('button', { name: 'Salvar Ficha' }).click()

    const body = (await put).postDataJSON()
    expect(body.nome_completo).toBe('Bruno Vasconcellos')
    expect(body).not.toHaveProperty('concluir')
    await expect(
      page.getByText('Ficha do hóspede 2 salva com sucesso!')
    ).toBeVisible()
    await expect(page.getByText('2/2 preenchida(s)')).toBeVisible()
  })

  test('mostra só "Pendente" e "Preenchida" nas fichas (Rev. 2, CA28)', async ({
    page,
  }) => {
    await page.goto('/fnrh/fnrh-valido')

    await expect(page.getByText('1/2 preenchida(s)')).toBeVisible()
    await expect(page.getByText('Rascunho')).toHaveCount(0)
    await expect(page.getByText('Pendente').first()).toBeVisible()
  })
})
