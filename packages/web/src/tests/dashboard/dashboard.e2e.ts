import { expect, type Page, test } from '@playwright/test'
import { make_dashboard_overview } from '../../mocks/dashboard/dashboard_handlers'
import { login_as_staff } from '../utils/login_as_staff'

const TODAY = '2026-11-28'
const OTHER_DAY = '2026-11-29'

function card(page: Page, title: string) {
  return page.getByRole('group', { name: title })
}

function date_field(page: Page) {
  return page.getByRole('textbox', { name: 'Data' })
}

function overview_request(page: Page, date: string) {
  return page.waitForRequest(request => {
    const url = new URL(request.url())
    return (
      request.method() === 'GET' &&
      url.pathname === '/dashboard/overview' &&
      url.searchParams.get('date') === date
    )
  })
}

test.describe('US1 - recepcionista acompanha check-ins e check-outs realizados hoje', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 28, 10))
  })

  test('mostra os check-ins e check-outs realizados hoje e as reservas "Para hoje"', async ({
    page,
  }) => {
    const expected = make_dashboard_overview(TODAY)
    const request = overview_request(page, TODAY)

    await login_as_staff(page)
    await request

    await expect(date_field(page)).toHaveValue('28/11/2026')
    await expect(card(page, 'Check-ins Hoje')).toContainText(
      String(expected.check_ins)
    )
    await expect(card(page, 'Check-ins Hoje')).toContainText(
      'Entradas realizadas hoje'
    )
    await expect(card(page, 'Check-outs Hoje')).toContainText(
      String(expected.check_outs)
    )
    await expect(card(page, 'Check-outs Hoje')).toContainText(
      'Saídas realizadas hoje'
    )
    await expect(card(page, 'Reservas Confirmadas')).toContainText(
      String(expected.confirmed_reservations)
    )
    await expect(card(page, 'Reservas Confirmadas')).toContainText('Para hoje')
    await expect(page.getByText(/período/i)).toHaveCount(0)
  })
})

test.describe('US2 - gerente escolhe uma data e vê a operação daquele dia', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 28, 10))
    await login_as_staff(page)
  })

  test('troca a data no DatePicker, refaz a consulta e atualiza os cards', async ({
    page,
  }) => {
    const expected = make_dashboard_overview(OTHER_DAY)
    const field = date_field(page)
    const request = overview_request(page, OTHER_DAY)

    await field.click()
    await field.press('ControlOrMeta+a')
    await field.press('Backspace')
    await field.pressSequentially('29112026')
    await request

    await expect(field).toHaveValue('29/11/2026')
    await expect(card(page, 'Check-ins Hoje')).toContainText(
      String(expected.check_ins)
    )
    await expect(card(page, 'Total de Pessoas')).toContainText(
      String(expected.total_guests)
    )
    await expect(card(page, 'Taxa de Ocupação')).toContainText(
      `${expected.occupancy_rate}%`
    )
    await expect(card(page, 'Quartos Ocupados')).toContainText(
      String(expected.occupied_rooms)
    )
    await expect(card(page, 'Quartos Disponíveis')).toContainText(
      String(expected.available_rooms)
    )
  })

  test('mostra as distribuições por regime e por categoria do dia', async ({
    page,
  }) => {
    const expected = make_dashboard_overview(TODAY)

    for (const item of expected.guests_by_meal_plan) {
      await expect(page.getByText(item.title, { exact: true })).toBeVisible()
    }
    for (const item of expected.rooms_by_category) {
      await expect(page.getByText(item.name, { exact: true })).toBeVisible()
    }
  })

  test('escolhe a data pelo calendário do DatePicker', async ({ page }) => {
    const request = overview_request(page, '2026-11-30')

    await page.getByRole('button', { name: 'Abrir calendário' }).click()
    await page.getByRole('button', { name: /30 de novembro de 2026/ }).click()
    await request

    await expect(date_field(page)).toHaveValue('30/11/2026')
  })
})
