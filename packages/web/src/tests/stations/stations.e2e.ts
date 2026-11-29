import { expect, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

// The MSW store resets on every full reload: each test starts with a single
// `page.goto` and navigates client-side afterwards, so created stations survive.

async function open_stations(page: Page) {
  await page.goto('/configuracoes/estacoes')
  await expect(page.getByRole('heading', { name: /estações/i })).toBeVisible()
}

async function add_table(page: Page, identificacao: string) {
  await page.getByRole('button', { name: /adicionar mesa/i }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(/identificação/i).fill(identificacao)
  await dialog.getByRole('button', { name: /adicionar|salvar/i }).click()
  await expect(dialog).toBeHidden()
}

function map_table(page: Page, identificacao: string) {
  return page
    .getByRole('tabpanel')
    .getByRole('button', { name: new RegExp(identificacao) })
}

/** Drags a table by whole cells; a 2x2 table is two cells wide. */
async function drag_table(
  page: Page,
  identificacao: string,
  cells_x: number,
  cells_y: number
) {
  const box = await map_table(page, identificacao).boundingBox()
  if (!box) throw new Error(`table ${identificacao} is not visible`)
  const cell = box.width / 2
  const start_x = box.x + box.width / 2
  const start_y = box.y + box.height / 2
  await page.mouse.move(start_x, start_y)
  await page.mouse.down()
  await page.mouse.move(start_x + cells_x * cell, start_y + cells_y * cell, {
    steps: 10,
  })
  await page.mouse.up()
}

async function create_station(
  page: Page,
  descricao: string,
  tables: string[] = []
) {
  await page.getByRole('link', { name: /nova estação/i }).click()
  await expect(page).toHaveURL(/\/configuracoes\/estacoes\/novo$/)
  await page.getByLabel(/descrição/i).fill(descricao)
  for (const identificacao of tables) await add_table(page, identificacao)
  await page.getByRole('button', { name: /salvar/i }).click()
  await expect(page.getByText(/estação (criada|cadastrada)/i)).toBeVisible()
  await expect(page).toHaveURL(/\/configuracoes\/estacoes(\?.*)?$/)
}

async function delete_station(page: Page, descricao: string) {
  await page
    .getByRole('row', { name: new RegExp(descricao) })
    .getByRole('button', { name: new RegExp(`excluir ${descricao}`, 'i') })
    .click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: /^excluir$/i })
    .click()
}

test.describe('Configurações - estações do PDV', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
  })

  test.describe('CA11 - menu', () => {
    test('abre Estações pelo menu Configurações', async ({ page }) => {
      await page.getByRole('button', { name: 'Menu' }).click()
      await page.getByRole('searchbox', { name: 'Filtrar menu' }).fill('esta')

      await page.getByRole('link', { name: 'Estações' }).click()

      await expect(page).toHaveURL(/\/configuracoes\/estacoes$/)
      await expect(
        page.getByRole('heading', { name: /estações/i })
      ).toBeVisible()
    })
  })

  test.describe('CA13/CA14/CA15 - criar e posicionar mesas', () => {
    test('cria uma estação, arrasta uma mesa e alterna entre 2D e 3D', async ({
      page,
    }) => {
      await open_stations(page)
      await page.getByRole('link', { name: /nova estação/i }).click()
      await page.getByLabel(/descrição/i).fill('Salão E2E')

      await add_table(page, 'M1')
      await add_table(page, 'M2')
      await expect(map_table(page, 'M1')).toBeVisible()
      await expect(map_table(page, 'M2')).toBeVisible()

      const label_before = await map_table(page, 'M2').getAttribute(
        'aria-label'
      )
      await drag_table(page, 'M2', 3, 2)
      await expect(map_table(page, 'M2')).not.toHaveAttribute(
        'aria-label',
        label_before ?? ''
      )
      const label_after_drag = await map_table(page, 'M2').getAttribute(
        'aria-label'
      )

      // Dropping M2 onto M1 is an invalid move: the position must not change.
      const m1_box = await map_table(page, 'M1').boundingBox()
      const m2_box = await map_table(page, 'M2').boundingBox()
      if (!m1_box || !m2_box) throw new Error('tables are not visible')
      await page.mouse.move(
        m2_box.x + m2_box.width / 2,
        m2_box.y + m2_box.height / 2
      )
      await page.mouse.down()
      await page.mouse.move(
        m1_box.x + m1_box.width / 2,
        m1_box.y + m1_box.height / 2,
        { steps: 10 }
      )
      await page.mouse.up()
      await expect(map_table(page, 'M2')).toHaveAttribute(
        'aria-label',
        label_after_drag ?? ''
      )

      await page.getByRole('tab', { name: '3D' }).click()
      const panel_3d = page.getByRole('tabpanel')
      await expect(panel_3d.getByText('M1')).toBeVisible()
      await expect(panel_3d.getByText('M2')).toBeVisible()

      await page.getByRole('tab', { name: '2D' }).click()
      await expect(map_table(page, 'M2')).toHaveAttribute(
        'aria-label',
        label_after_drag ?? ''
      )

      await page.getByRole('button', { name: /salvar/i }).click()
      await expect(page.getByText(/estação (criada|cadastrada)/i)).toBeVisible()
      await expect(page).toHaveURL(/\/configuracoes\/estacoes(\?.*)?$/)
      const row = page.getByRole('row', { name: /Salão E2E/ })
      await expect(row).toContainText('2')
      await expect(row).toContainText(/ativa/i)

      await row.getByRole('link', { name: /editar salão e2e/i }).click()
      await expect(page).toHaveURL(/\/configuracoes\/estacoes\/.+\/editar$/)
      await expect(page.getByLabel(/descrição/i)).toHaveValue('Salão E2E')
      await expect(map_table(page, 'M2')).toHaveAttribute(
        'aria-label',
        label_after_drag ?? ''
      )
    })
  })

  test.describe('CA12/CA13 - editar, desativar e excluir', () => {
    test('edita a estação, move uma mesa pelo teclado e salva', async ({
      page,
    }) => {
      await open_stations(page)
      await create_station(page, 'Bar E2E', ['B1'])

      await page
        .getByRole('row', { name: /Bar E2E/ })
        .getByRole('link', { name: /editar bar e2e/i })
        .click()
      await page.getByLabel(/descrição/i).fill('Bar E2E Piscina')
      const before = await map_table(page, 'B1').getAttribute('aria-label')
      await map_table(page, 'B1').click()
      await page.keyboard.press('ArrowRight')
      await expect(map_table(page, 'B1')).not.toHaveAttribute(
        'aria-label',
        before ?? ''
      )
      await page.getByRole('button', { name: /salvar/i }).click()

      await expect(page.getByText(/estação atualizada/i)).toBeVisible()
      await expect(
        page.getByRole('row', { name: /Bar E2E Piscina/ })
      ).toBeVisible()
    })

    test('desativa e reativa uma estação', async ({ page }) => {
      await open_stations(page)
      await create_station(page, 'Lounge E2E')
      const row = page.getByRole('row', { name: /Lounge E2E/ })

      await row.getByRole('button', { name: /desativar lounge e2e/i }).click()
      await expect(page.getByText(/estação desativada/i)).toBeVisible()
      await expect(row).toContainText(/inativa/i)

      await row.getByRole('button', { name: /^ativar lounge e2e/i }).click()
      await expect(page.getByText(/estação ativada/i)).toBeVisible()
    })

    test('bloqueia a exclusão de estação com mesas (409)', async ({ page }) => {
      await open_stations(page)
      await create_station(page, 'Varanda E2E', ['V1'])

      await delete_station(page, 'Varanda E2E')

      await expect(page.getByText(/mesas/i).first()).toBeVisible()
      await expect(page.getByText(/estação excluída/i)).toHaveCount(0)
      await expect(page.getByRole('row', { name: /Varanda E2E/ })).toBeVisible()
    })

    test('exclui uma estação sem mesas', async ({ page }) => {
      await open_stations(page)
      await create_station(page, 'Vazia E2E')

      await delete_station(page, 'Vazia E2E')

      await expect(page.getByText(/estação excluída/i)).toBeVisible()
      await expect(page.getByRole('row', { name: /Vazia E2E/ })).toHaveCount(0)
    })
  })
})
