import { expect, type Page, test } from '@playwright/test'

const PRIMARY_PADRAO = '#00468c'
const CAMPOS_TEMA_PUBLICO = [
  'cor_destaque',
  'cor_fundo',
  'cor_primaria',
  'cor_secundaria',
  'cor_superficie',
  'cor_texto_principal',
  'cor_texto_secundario',
  'logo_principal',
]

function css_var(page: Page, nome: string) {
  return page.evaluate(
    n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
    nome
  )
}

test.describe('FNRH pública: tema do hotel', () => {
  test.describe('US1: paleta e logo do hotel', () => {
    test('aplica paleta e logo do hotel ao abrir o link', async ({ page }) => {
      await page.goto('/fnrh/fnrh-tema')

      await expect(
        page.getByRole('heading', { name: 'Hotel Ametista' })
      ).toBeVisible()
      await expect(page.getByTestId('fnrh-logo-hotel')).toBeVisible()
      expect(await css_var(page, '--primary')).toBe('#7c3aed')
      expect(await css_var(page, '--background')).toBe('#fdf4ff')
    })

    test('o tema do hotel prevalece sobre o modo escuro do sistema', async ({
      page,
    }) => {
      await page.addInitScript(() => {
        localStorage.setItem('roomio-theme', 'dark')
      })

      await page.goto('/fnrh/fnrh-tema')

      await expect(
        page.getByRole('heading', { name: 'Hotel Ametista' })
      ).toBeVisible()
      expect(await css_var(page, '--primary')).toBe('#7c3aed')
      expect(await css_var(page, '--background')).toBe('#fdf4ff')
      expect(
        await page.evaluate(() => localStorage.getItem('roomio-theme'))
      ).toBe('dark')
    })

    test('o menu de seleção usa a cor de superfície do hotel', async ({
      page,
    }) => {
      await page.goto('/fnrh/fnrh-tema')
      await expect(
        page.getByRole('heading', { name: 'Hotel Ametista' })
      ).toBeVisible()

      await page
        .getByRole('combobox')
        .filter({ hasText: 'CPF' })
        .first()
        .click()

      const lista = page.getByRole('listbox')
      await expect(lista).toBeVisible()
      // O navegador serializa a cor computada em formatos diferentes
      // (rgb/color(srgb)); rasteriza num canvas para comparar os canais RGB.
      const rgb = await lista.evaluate(el => {
        const ctx = document.createElement('canvas').getContext('2d')
        if (!ctx) throw new Error('canvas indisponível')
        ctx.fillStyle = getComputedStyle(el).backgroundColor
        ctx.fillRect(0, 0, 1, 1)
        return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3))
      })
      expect(rgb).toEqual([250, 245, 255])
    })
  })

  test.describe('US2: fallback para o padrão do sistema', () => {
    test('hotel sem tema mantém o visual padrão com o ícone', async ({
      page,
    }) => {
      await page.goto('/fnrh/fnrh-valido')

      await expect(
        page.getByRole('heading', { name: 'Hotel Fazenda Paraíso' })
      ).toBeVisible()
      await expect(page.getByTestId('fnrh-icone-hotel')).toBeVisible()
      expect(await css_var(page, '--primary')).toBe(PRIMARY_PADRAO)
    })

    test('logo inválido cai no ícone sem imagem quebrada', async ({ page }) => {
      await page.goto('/fnrh/fnrh-logo-invalido')

      await expect(page.getByTestId('fnrh-icone-hotel')).toBeVisible()
      await expect(page.getByTestId('fnrh-logo-hotel')).toHaveCount(0)
    })

    test('tema sem logo aplica as cores e mostra o ícone', async ({ page }) => {
      await page.goto('/fnrh/fnrh-tema-sem-logo')

      await expect(page.getByTestId('fnrh-icone-hotel')).toBeVisible()
      expect(await css_var(page, '--primary')).toBe('#7c3aed')
    })

    test('link inexistente mostra ficha indisponível com cores padrão', async ({
      page,
    }) => {
      await page.goto('/fnrh/token-inexistente')

      await expect(
        page.getByRole('heading', { name: 'Ficha não disponível' })
      ).toBeVisible({ timeout: 20_000 }) // react-query retries failed requests first
      expect(await css_var(page, '--primary')).toBe(PRIMARY_PADRAO)
    })
  })

  test.describe('US3: exposição mínima e sem vazamento entre páginas', () => {
    test('a resposta expõe somente os 8 campos públicos do tema', async ({
      page,
    }) => {
      const resposta = page.waitForResponse(
        r =>
          r.url().includes('/reservas/publico/fnrh-tema') &&
          r.request().method() === 'GET'
      )

      await page.goto('/fnrh/fnrh-tema')

      const body = await (await resposta).json()
      expect(Object.keys(body.tema).sort()).toEqual(CAMPOS_TEMA_PUBLICO)
    })

    test('a paleta não vaza ao navegar para o link de um hotel sem tema', async ({
      page,
    }) => {
      await page.goto('/fnrh/fnrh-tema')
      await expect(page.getByTestId('fnrh-logo-hotel')).toBeVisible()
      expect(await css_var(page, '--primary')).toBe('#7c3aed')

      await page.goto('/fnrh/fnrh-valido')

      await expect(
        page.getByRole('heading', { name: 'Hotel Fazenda Paraíso' })
      ).toBeVisible()
      expect(await css_var(page, '--primary')).toBe(PRIMARY_PADRAO)
    })
  })
})
