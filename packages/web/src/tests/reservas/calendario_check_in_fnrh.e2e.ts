import { expect, test } from '@playwright/test'
import {
  abrir_calendario,
  barra_de,
  QUARTO_102_ID,
} from '../utils/calendario_reservas'

async function abrir_check_in_da_102(page: import('@playwright/test').Page) {
  await barra_de(page, QUARTO_102_ID, '2026-12-02').click()
  await page.getByRole('button', { name: 'Check-in' }).click()
  const dialog = page.getByRole('dialog', { name: 'Confirmar check-in' })
  await expect(dialog.getByText('2 fichas FNRH pendentes')).toBeVisible()
  return dialog
}

test.describe('Calendário: check-in com fichas FNRH pendentes (US3)', () => {
  test.beforeEach(async ({ page }) => {
    await abrir_calendario(page)
  })

  test('abre a ficha do primeiro hóspede pendente em nova aba sem fazer check-in', async ({
    page,
  }) => {
    const dialog = await abrir_check_in_da_102(page)

    const [nova_aba] = await Promise.all([
      page.context().waitForEvent('page'),
      dialog.getByRole('button', { name: 'Preencher FNRH' }).click(),
    ])

    await expect(nova_aba).toHaveURL(/\/reservas\/reserva-102/)
    await expect(
      nova_aba.getByRole('dialog', { name: /Ficha FNRH - Hóspede Titular/ })
    ).toBeVisible()

    await expect(page).toHaveURL(/\/reservas\/calendario$/)
    await expect(dialog).toBeVisible()
    await expect(
      barra_de(page, QUARTO_102_ID, '2026-12-02')
    ).not.toHaveAttribute('data-status', 'check_in')
  })

  test('não exibe o aviso de preenchimento opcional e lista as fichas só como pendentes (Rev. 2, CA28)', async ({
    page,
  }) => {
    const dialog = await abrir_check_in_da_102(page)

    await expect(dialog.getByText('O preenchimento é opcional.')).toHaveCount(0)
    await expect(dialog.getByText('Carlos Lima - Pendente')).toBeVisible()
    await expect(dialog.getByText(/Rascunho/)).toHaveCount(0)
  })

  test('faz o check-in sem preencher e permanece no calendário', async ({
    page,
  }) => {
    const dialog = await abrir_check_in_da_102(page)

    await dialog.getByRole('button', { name: 'Check-in' }).click()

    await expect(barra_de(page, QUARTO_102_ID, '2026-12-02')).toHaveAttribute(
      'data-status',
      'check_in'
    )
    await expect(page).toHaveURL(/\/reservas\/calendario$/)
  })
})
