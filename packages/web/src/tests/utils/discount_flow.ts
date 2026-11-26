import { expect, type Locator, type Page } from '@playwright/test'

/** Opens "Nova reserva", fills a 3-night stay and picks suite 101 (grid visible). */
export async function open_new_reservation_until_grid(page: Page) {
  await page.goto('/reservas/nova')
  await page.getByLabel('Data de Check-in *').pressSequentially('01122026')
  await page.getByLabel('Data de Check-out *').pressSequentially('04122026')
  await page.getByRole('button', { name: /Pensão Completa/ }).click()
  await page.getByRole('button', { name: /Suíte 101/ }).click()
  await expect(page.getByRole('table')).toBeVisible()
}

/** Opens "Novo orçamento", fills a 3-night stay and picks the category (grid visible). */
export async function open_new_quote_until_grid(page: Page) {
  await page.goto('/reservas/orcamentos/novo')
  await page.getByLabel('Data de Check-in *').pressSequentially('01122026')
  await page.getByLabel('Data de Check-out *').pressSequentially('04122026')
  await page.getByRole('button', { name: /Pensão Completa/ }).click()
  await page.getByRole('button', { name: /Suíte Luxo/ }).click()
  await expect(page.getByRole('table')).toBeVisible()
}

/** One "Desc. (%)" input per night, in table order. */
export function discount_fields(page: Page): Locator {
  return page.getByLabel(/^Desc\. \(%\)/)
}

/** Releases the discount in the limit modal with the given master and password. */
export async function release_with_master(
  page: Page,
  master: string,
  password: string
) {
  const dialog = page.getByRole('dialog').last()
  await dialog.getByRole('combobox', { name: /usuário master/i }).click()
  await page.getByRole('option', { name: master }).click()
  await dialog.getByLabel(/senha/i).fill(password)
  await dialog.getByRole('button', { name: 'Confirmar' }).click()
}
