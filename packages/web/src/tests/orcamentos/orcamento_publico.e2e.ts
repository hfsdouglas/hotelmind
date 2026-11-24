import { expect, type Locator, test } from '@playwright/test'

// Chromium pode serializar cores como `rgb(...)` ou `color(srgb ...)`; rasteriza
// a cor computada num canvas para comparar sempre em RGB 0-255.
async function cor_de_fundo_rgb(locator: Locator): Promise<string> {
  return locator.evaluate(el => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('canvas indisponível')
    ctx.fillStyle = getComputedStyle(el).backgroundColor
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  })
}

test.describe('Orçamento público (web)', () => {
  test('exibe a proposta ao abrir o link do orçamento', async ({ page }) => {
    await page.goto('/orcamento/orcamento-valido')

    await expect(page.getByText('Olá, Renata Vasconcellos!')).toBeVisible()
    await expect(page.getByText('Chalé Família')).toBeVisible()
    await expect(page.getByText('Pensão Completa')).toBeVisible()
    await expect(page.getByText('2 Adultos')).toBeVisible()
    await expect(page.getByText('1 Criança')).toBeVisible()
    await expect(page.getByText('20/12/2026').first()).toBeVisible()
    await expect(page.getByText('R$ 1.000,00').first()).toBeVisible()
  })

  test('mostra mensagem de proposta não encontrada para token inválido', async ({
    page,
  }) => {
    await page.goto('/orcamento/token-inexistente')

    await expect(
      page.getByRole('heading', { name: 'Proposta não encontrada' })
    ).toBeVisible({ timeout: 20_000 }) // react-query retries failed requests first
  })

  test.describe('tema do hotel', () => {
    test('aplica as cores do hotel', async ({ page }) => {
      await page.goto('/orcamento/orcamento-tematizado')

      const botao = page.getByRole('button', { name: /Reservar Agora/ })
      await expect(botao).toBeVisible()
      expect(await cor_de_fundo_rgb(botao)).toBe('rgb(124, 58, 237)')
      expect(
        await cor_de_fundo_rgb(page.getByTestId('orcamento-publico'))
      ).toBe('rgb(255, 247, 237)')

      // A paleta do hotel vence a preferência escura armazenada
      await page.evaluate(() => localStorage.setItem('theme', 'dark'))
      await page.reload()

      const botao_escuro = page.getByRole('button', { name: /Reservar Agora/ })
      await expect(botao_escuro).toBeVisible()
      expect(await cor_de_fundo_rgb(botao_escuro)).toBe('rgb(124, 58, 237)')
    })

    test('exibe o logo do hotel', async ({ page }) => {
      await page.goto('/orcamento/orcamento-tematizado')

      await expect(
        page.getByRole('img', { name: 'Hotel Fazenda Paraíso' })
      ).toHaveCount(2)
      await expect(page.getByTestId('marca-hotel-icone-padrao')).toHaveCount(0)

      await page.goto('/orcamento/orcamento-sem-logo')

      await expect(page.getByText('Olá, Renata Vasconcellos!')).toBeVisible()
      await expect(
        page.getByRole('img', { name: 'Hotel Fazenda Paraíso' })
      ).toHaveCount(0)
      await expect(page.getByTestId('marca-hotel-icone-padrao')).toHaveCount(2)
    })

    test('usa o padrão do sistema sem tema', async ({ page }) => {
      await page.goto('/orcamento/orcamento-valido')

      const botao = page.getByRole('button', { name: /Reservar Agora/ })
      await expect(botao).toBeVisible()
      expect(await cor_de_fundo_rgb(botao)).toBe('rgb(0, 70, 140)')
      await expect(page.getByTestId('marca-hotel-icone-padrao')).toHaveCount(2)
    })
  })
})
