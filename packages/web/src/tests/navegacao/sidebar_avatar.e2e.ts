import { expect, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

test.describe('Avatar do menu lateral', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
    await page.getByRole('button', { name: 'Menu' }).click()
  })

  test('mostra as iniciais do usuario em avatar squircle com anel on_primary', async ({
    page,
  }) => {
    const avatar = page
      .locator('[data-slot="avatar"]')
      .filter({ hasText: 'TU' })

    await expect(avatar).toBeVisible()
    await expect(avatar).toHaveAttribute('data-tone', 'on_primary')
    await expect(avatar).toHaveCSS('border-top-width', '3px')
    await expect(avatar).toHaveCSS('border-top-left-radius', '16px')
    await expect(avatar).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
  })

  test('sidebar tem 320px e avatar quadrado com a altura do bloco de informacoes', async ({
    page,
  }) => {
    const aside = page.locator('aside')
    const avatar = page
      .locator('[data-slot="avatar"]')
      .filter({ hasText: 'TU' })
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
      .filter({ hasText: 'TU' })
    const content = avatar.getByText('TU')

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
