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
    await expect(avatar).toHaveCSS('border-top-width', '2px')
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
    const link = page.getByRole('link', { name: 'Editar meu perfil' })
    const info = link.locator('xpath=following-sibling::div[1]')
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

  test('mantem folga de 4px entre o conteudo e o anel de 2px', async ({
    page,
  }) => {
    const avatar = page
      .locator('[data-slot="avatar"]')
      .filter({ hasText: 'TU' })
    const content = avatar.getByText('TU')

    await expect(avatar).toBeVisible()
    await expect(avatar).toHaveCSS('padding-top', '4px')
    await expect(avatar).toHaveCSS('padding-left', '4px')
    await expect(avatar).toHaveCSS('border-top-width', '2px')

    const avatar_box = await avatar.boundingBox()
    const content_box = await content.boundingBox()

    expect(
      Math.abs((content_box?.width ?? 0) - ((avatar_box?.width ?? 0) - 12))
    ).toBeLessThanOrEqual(1)
    expect(
      Math.abs((content_box?.width ?? 0) - (content_box?.height ?? -1))
    ).toBeLessThanOrEqual(1)
  })

  test('hover mostra cursor pointer, overlay de edicao e preserva o anel', async ({
    page,
  }) => {
    const link = page.getByRole('link', { name: 'Editar meu perfil' })
    const avatar = link.locator('[data-slot="avatar"]')
    const overlay = link.locator('[data-slot="avatar-edit-overlay"]')
    const border_before = await avatar.evaluate(
      el => getComputedStyle(el).borderTopColor
    )
    await expect(overlay).toHaveCSS('opacity', '0')

    await link.hover()

    await expect(link).toHaveCSS('cursor', 'pointer')
    await expect(overlay).toHaveCSS('opacity', '1')
    await expect(avatar).toHaveCSS('border-top-color', border_before)
  })

  test('foco por teclado mostra o mesmo overlay de edicao', async ({
    page,
  }) => {
    const link = page.getByRole('link', { name: 'Editar meu perfil' })
    const overlay = link.locator('[data-slot="avatar-edit-overlay"]')

    await link.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')

    await expect(link).toBeFocused()
    await expect(overlay).toHaveCSS('opacity', '1')
  })

  test('clicar no avatar abre a tela Meu perfil', async ({ page }) => {
    await page.getByRole('link', { name: 'Editar meu perfil' }).click()

    await expect(page).toHaveURL(/\/perfil$/)
    await expect(
      page.getByRole('heading', { name: 'Meu perfil' })
    ).toBeVisible()
  })
})
