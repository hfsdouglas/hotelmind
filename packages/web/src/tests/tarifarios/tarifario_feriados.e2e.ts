import { expect, type Locator, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

test.use({ timezoneId: 'America/Sao_Paulo' })

function day_in_month(page: Page, month_key: string, iso_date: string) {
  const block = page.getByTestId(`calendar-month-block-${month_key}`)
  return {
    cell: block.getByTestId(`calendar-day-cell-${iso_date}`),
    button: block.getByTestId(`calendar-day-${iso_date}`),
  }
}

async function expect_holiday(
  day: { cell: Locator; button: Locator },
  name: string
) {
  await expect(day.cell).toHaveAttribute('data-holiday', 'true')
  await expect(day.cell.getByText(name, { exact: true })).toBeVisible()
  await expect(day.button).toHaveAttribute(
    'aria-label',
    new RegExp(`Feriado: ${name}`)
  )
}

test.describe('Novo tarifário: destaque de feriados no calendário (HU02)', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 1))
    await login_as_staff(page)
    await page.goto('/tarifarios/novo')
    await expect(page.getByTestId('tarifario-calendar')).toBeVisible()
  })

  test('mostra o Natal destacado na célula, com aria-label', async ({
    page,
  }) => {
    await expect_holiday(day_in_month(page, '2026-12', '2026-12-25'), 'Natal')
  })

  test('não destaca um dia comum', async ({ page }) => {
    await expect_holiday(day_in_month(page, '2026-12', '2026-12-25'), 'Natal')

    const ordinary = day_in_month(page, '2026-12', '2026-12-24')
    await expect(ordinary.cell).not.toHaveAttribute('data-holiday', 'true')
    await expect(ordinary.button).not.toHaveAttribute('aria-label', /Feriado/)
  })

  test('na visão de 12 meses que cruza o ano, destaca os feriados dos dois anos (CA08)', async ({
    page,
  }) => {
    await page.getByTestId('calendar-view-12').click()

    await expect_holiday(day_in_month(page, '2026-12', '2026-12-25'), 'Natal')
    await expect_holiday(
      day_in_month(page, '2027-01', '2027-01-01'),
      'Confraternização Universal'
    )
    await expect_holiday(
      day_in_month(page, '2027-04', '2027-04-21'),
      'Tiradentes'
    )
  })
})
