import { expect, test } from '@playwright/test'
import { loginAsAdmin } from '../utils/login_as_admin'

test.describe('Avatar do menu lateral (admin)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
    // The menu toggle is an icon-only button in the top bar (no accessible name).
    await page.getByRole('banner').getByRole('button').first().click()
  })

  test('mostra as iniciais do admin em avatar squircle com anel default', async ({
    page,
  }) => {
    const avatar = page
      .locator('[data-slot="avatar"]')
      .filter({ hasText: 'AT' })

    await expect(avatar).toBeVisible()
    await expect(avatar).toHaveAttribute('data-tone', 'default')
    await expect(avatar).toHaveCSS('border-top-width', '3px')
    await expect(avatar).toHaveCSS('border-top-left-radius', '16px')
  })

  test('sidebar tem 320px e avatar quadrado com a altura do bloco de informacoes', async ({
    page,
  }) => {
    const aside = page.locator('aside')
    const avatar = page
      .locator('[data-slot="avatar"]')
      .filter({ hasText: 'AT' })
    const info = avatar.locator('xpath=following-sibling::div[1]')
    await expect(info.getByText('Sair')).toBeVisible()

    const aside_box = await aside.boundingBox()
    const avatar_box = await avatar.boundingBox()
    const info_box = await info.boundingBox()

    expect(aside_box?.width).toBe(320)
    expect(
      Math.abs((avatar_box?.width ?? 0) - (avatar_box?.height ?? -1))
    ).toBeLessThanOrEqual(1)
    expect(
      Math.abs((avatar_box?.height ?? 0) - (info_box?.height ?? -1))
    ).toBeLessThanOrEqual(1)
  })

  test('mantem folga de 4px entre o conteudo e o anel de 3px', async ({
    page,
  }) => {
    const avatar = page
      .locator('[data-slot="avatar"]')
      .filter({ hasText: 'AT' })
    const content = avatar.getByText('AT')

    await expect(avatar).toBeVisible()
    await expect(avatar).toHaveCSS('padding-top', '4px')
    await expect(avatar).toHaveCSS('padding-left', '4px')
    await expect(avatar).toHaveCSS('border-top-width', '3px')

    const avatar_box = await avatar.boundingBox()
    const content_box = await content.boundingBox()

    expect(
      Math.abs((content_box?.width ?? 0) - ((avatar_box?.width ?? 0) - 14))
    ).toBeLessThanOrEqual(1)
    expect(
      Math.abs((content_box?.width ?? 0) - (content_box?.height ?? -1))
    ).toBeLessThanOrEqual(1)
  })
})
