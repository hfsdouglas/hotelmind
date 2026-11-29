import { expect, type Locator, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

test.use({ timezoneId: 'America/Sao_Paulo' })

function day_header(page: Page, day_month: string): Locator {
  return page.getByRole('columnheader', {
    name: new RegExp(day_month.replace('/', '\\/')),
  })
}

async function open_calendar_on(page: Page, date: Date) {
  await page.clock.setFixedTime(date)
  await login_as_staff(page)
  await page.goto('/reservas/calendario')
  await expect(day_header(page, '01/01')).toBeVisible()
}

test.describe('Calendário de reservas: destaque de feriados (HU01)', () => {
  test.beforeEach(async ({ page }) => {
    await open_calendar_on(page, new Date(2026, 11, 30))
  })

  test('destaca o cabeçalho de 01/01 sem mostrar o nome com o tooltip fechado', async ({
    page,
  }) => {
    const header = day_header(page, '01/01')

    await expect(header).toHaveAttribute('data-holiday', 'true')
    await expect(
      header.getByText('Confraternização Universal', { exact: true })
    ).toHaveCount(0)
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  })

  test('mostra o nome do feriado num tooltip ao passar o mouse na data', async ({
    page,
  }) => {
    const date = day_header(page, '01/01').getByText('01/01', { exact: true })

    await date.hover()

    await expect(page.getByRole('tooltip')).toContainText(
      'Confraternização Universal'
    )

    await page.mouse.move(0, 0)

    await expect(page.getByRole('tooltip')).toHaveCount(0)
  })

  test('mostra o tooltip quando a data recebe foco pelo teclado', async ({
    page,
  }) => {
    const date = day_header(page, '01/01').getByText('01/01', { exact: true })

    await date.focus()

    await expect(date).toBeFocused()
    await expect(page.getByRole('tooltip')).toContainText(
      'Confraternização Universal'
    )
  })

  test('destaca a data do feriado com uma cor diferente da de um dia comum', async ({
    page,
  }) => {
    await expect(day_header(page, '01/01')).toHaveAttribute(
      'data-holiday',
      'true'
    )
    const text_color = (day_month: string) =>
      day_header(page, day_month)
        .getByText(day_month, { exact: true })
        .evaluate(el => getComputedStyle(el).color)

    expect(await text_color('01/01')).not.toBe(await text_color('02/01'))
  })

  test('expõe o texto acessível "Feriado: <nome>" no cabeçalho do feriado', async ({
    page,
  }) => {
    await expect(
      page.getByRole('columnheader', {
        name: /Feriado: Confraternização Universal/,
      })
    ).toContainText('01/01')
  })

  test('não destaca dias comuns', async ({ page }) => {
    await expect(day_header(page, '01/01')).toHaveAttribute(
      'data-holiday',
      'true'
    )

    await expect(day_header(page, '31/12')).not.toHaveAttribute(
      'data-holiday',
      'true'
    )
    await expect(day_header(page, '02/01')).not.toHaveAttribute(
      'data-holiday',
      'true'
    )
  })
})

test.describe('Calendário de reservas: feriado que é hoje (HU01, CA13)', () => {
  async function header_background(page: Page, date: Date, day_month: string) {
    await page.clock.setFixedTime(date)
    await page.goto('/reservas/calendario')
    const header = day_header(page, day_month)
    await expect(header).toBeVisible()
    return header.evaluate(el => getComputedStyle(el).backgroundColor)
  }

  test('mantém o fundo de hoje quando hoje é feriado', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2027, 0, 2))
    await login_as_staff(page)
    const today_background = await header_background(
      page,
      new Date(2027, 0, 2),
      '02/01'
    )

    const holiday_today_background = await header_background(
      page,
      new Date(2027, 0, 1),
      '01/01'
    )

    await expect(day_header(page, '01/01')).toHaveAttribute(
      'data-holiday',
      'true'
    )
    expect(holiday_today_background).toBe(today_background)
  })
})
