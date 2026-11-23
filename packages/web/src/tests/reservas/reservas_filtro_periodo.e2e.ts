import { expect, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

const CODIGOS_DEZEMBRO = [
  'RES-0001',
  'RES-0101',
  'RES-0102',
  'RES-0103',
  'RES-0104',
]

function campo_de(page: Page) {
  return page.getByRole('textbox', { name: 'Check-in de' })
}

function campo_ate(page: Page) {
  return page.getByRole('textbox', { name: 'Check-in até' })
}

function linha(page: Page, codigo: string) {
  return page.getByRole('row', { name: new RegExp(codigo) })
}

async function apagar(campo: ReturnType<typeof campo_de>) {
  await campo.click()
  await campo.press('ControlOrMeta+a')
  await campo.press('Backspace')
}

async function digitar(campo: ReturnType<typeof campo_de>, ddmmaaaa: string) {
  await apagar(campo)
  await campo.pressSequentially(ddmmaaaa)
}

test.describe('US1 - mês atual por padrão', () => {
  test('mostra o mês atual e a lista vazia quando não há reservas em novembro', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 23))
    await login_as_staff(page)

    await page.goto('/reservas')

    await expect(campo_de(page)).toHaveValue('01/11/2026')
    await expect(campo_ate(page)).toHaveValue('30/11/2026')
    await expect(page.getByText('Nenhuma reserva encontrada.')).toBeVisible()
  })

  test('lista as reservas de dezembro quando hoje é 15/12/2026', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 15))
    await login_as_staff(page)

    await page.goto('/reservas')

    await expect(campo_de(page)).toHaveValue('01/12/2026')
    await expect(campo_ate(page)).toHaveValue('31/12/2026')
    await expect(linha(page, 'RES-0001')).toBeVisible()
    await expect(linha(page, 'RES-0104')).toBeVisible()
  })
})

test.describe('US2 - escolher outro período', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 15))
    await login_as_staff(page)
    await page.goto('/reservas')
    await expect(linha(page, 'RES-0001')).toBeVisible()
  })

  test('filtra pelo período digitado, grava a URL e sobrevive ao reload', async ({
    page,
  }) => {
    await digitar(campo_de(page), '05122026')
    await digitar(campo_ate(page), '10122026')

    await expect(linha(page, 'RES-0104')).toBeVisible()
    await expect(linha(page, 'RES-0103')).toBeVisible()
    await expect(linha(page, 'RES-0001')).toHaveCount(0)
    await expect(linha(page, 'RES-0101')).toHaveCount(0)
    await expect(linha(page, 'RES-0102')).toHaveCount(0)
    await expect(page).toHaveURL(/check_in_de=2026-12-05/)
    await expect(page).toHaveURL(/check_in_ate=2026-12-10/)

    await page.reload()

    await expect(campo_de(page)).toHaveValue('05/12/2026')
    await expect(campo_ate(page)).toHaveValue('10/12/2026')
    await expect(linha(page, 'RES-0104')).toBeVisible()
    await expect(linha(page, 'RES-0001')).toHaveCount(0)
  })

  test('aplica a data escolhida pelo calendário', async ({ page }) => {
    await page.getByRole('button', { name: 'Abrir calendário' }).first().click()
    await page.getByRole('gridcell', { name: '20', exact: true }).click()

    await expect(campo_de(page)).toHaveValue('20/12/2026')
    await expect(page).toHaveURL(/check_in_de=2026-12-20/)
    await expect(linha(page, 'RES-0001')).toBeVisible()
    await expect(linha(page, 'RES-0104')).toHaveCount(0)
  })

  test('ajusta o outro campo para o mesmo dia quando o intervalo inverteria', async ({
    page,
  }) => {
    await digitar(campo_ate(page), '10122026')
    await digitar(campo_de(page), '15122026')

    await expect(campo_ate(page)).toHaveValue('15/12/2026')
    await expect(page).toHaveURL(/check_in_de=2026-12-15/)
    await expect(page).toHaveURL(/check_in_ate=2026-12-15/)
  })

  test('mantém o período ao pesquisar por texto', async ({ page }) => {
    await digitar(campo_de(page), '05122026')
    await expect(linha(page, 'RES-0001')).toBeVisible()

    await page.getByPlaceholder(/buscar por código/i).fill('Diana')
    await page.getByRole('button', { name: 'Pesquisar' }).click()

    await expect(page).toHaveURL(/busca=Diana/)
    await expect(campo_de(page)).toHaveValue('05/12/2026')
  })
})

test.describe('US3 - remover limites', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 23))
    await login_as_staff(page)
  })

  test('apagar os dois campos lista todas as reservas e persiste no reload', async ({
    page,
  }) => {
    await page.goto('/reservas')
    await expect(page.getByText('Nenhuma reserva encontrada.')).toBeVisible()

    await apagar(campo_de(page))
    await apagar(campo_ate(page))

    for (const codigo of CODIGOS_DEZEMBRO) {
      await expect(linha(page, codigo)).toBeVisible()
    }

    await page.reload()

    await expect(campo_de(page)).toHaveValue('')
    await expect(campo_ate(page)).toHaveValue('')
    await expect(linha(page, 'RES-0001')).toBeVisible()
  })

  test('abrir /reservas sem parâmetros restaura o mês atual', async ({
    page,
  }) => {
    await page.goto('/reservas?check_in_de=&check_in_ate=')
    await expect(linha(page, 'RES-0001')).toBeVisible()

    await page.goto('/reservas')

    await expect(campo_de(page)).toHaveValue('01/11/2026')
    await expect(campo_ate(page)).toHaveValue('30/11/2026')
    await expect(page.getByText('Nenhuma reserva encontrada.')).toBeVisible()
  })
})
